import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import * as bcrypt from "bcrypt";
import { encrypt, decrypt, maskStripeKey } from "../utils/encryption.util";
import { ROLE_DEFAULT_PERMISSIONS, Permission } from "../auth/permissions";

@Injectable()
export class SuperAdminService {
  constructor(private prisma: PrismaService) {}

  // Restaurant Management
  async createRestaurant(data: { name: string; slug: string }) {
    const existing = await this.prisma.restaurant.findUnique({
      where: { slug: data.slug },
    });

    if (existing) {
      throw new ConflictException("Restaurant slug already exists");
    }

    return this.prisma.restaurant.create({
      data: {
        name: data.name,
        slug: data.slug,
      },
    });
  }

  async getAllRestaurants() {
    return this.prisma.restaurant.findMany({
      include: {
        _count: {
          select: {
            users: true,
            tables: true,
            menuItems: true,
            orders: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async getRestaurant(id: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id },
      include: {
        users: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
        },
        tables: true,
        _count: {
          select: {
            menuItems: true,
            orders: true,
          },
        },
      },
    });

    if (!restaurant) {
      throw new NotFoundException("Restaurant not found");
    }

    // Mask the Stripe keys for security
    const { stripePublishableKey, stripeSecretKey, ...rest } = restaurant;
    return {
      ...rest,
      hasStripeKeys: !!stripeSecretKey && !!stripePublishableKey,
      publishableKeyMasked: stripePublishableKey
        ? maskStripeKey(decrypt(stripePublishableKey))
        : null,
      secretKeyMasked: stripeSecretKey
        ? maskStripeKey(decrypt(stripeSecretKey))
        : null,
    };
  }

  async updateRestaurant(id: string, data: { name?: string; slug?: string }) {
    if (data.slug) {
      const existing = await this.prisma.restaurant.findFirst({
        where: {
          slug: data.slug,
          id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictException("Restaurant slug already exists");
      }
    }

    return this.prisma.restaurant.update({
      where: { id },
      data,
    });
  }

  async deleteRestaurant(id: string) {
    return this.prisma.restaurant.delete({
      where: { id },
    });
  }

  // User Management (for any restaurant)
  async createUser(data: {
    email: string;
    password: string;
    name: string;
    role: "USER" | "SUPER_ADMIN";
    restaurantId: string;
  }) {
    const existing = await this.prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existing) {
      throw new ConflictException("Email already exists");
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        password: hashedPassword,
        name: data.name,
        role: data.role,
        restaurantId: data.restaurantId,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        restaurantId: true,
        isActive: true,
        createdAt: true,
      },
    });

    // Assign default permissions based on role if USER
    if (data.role === "USER") {
      // Default to STAFF permissions for new users
      const defaultPermissions = ROLE_DEFAULT_PERMISSIONS.STAFF;
      await this.prisma.userPermission.createMany({
        data: defaultPermissions.map((permission) => ({
          userId: user.id,
          permission: permission as any,
        })),
      });
    }
    // SUPER_ADMIN users don't need permission records, they bypass all checks

    return user;
  }

  async getAllUsers() {
    return this.prisma.user.findMany({
      where: {
        role: { not: "SUPER_ADMIN" },
      },
      include: {
        restaurant: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async updateUser(
    userId: string,
    data: {
      name?: string;
      email?: string;
      role?: "USER" | "SUPER_ADMIN";
      isActive?: boolean;
      password?: string;
    },
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (user.role === "SUPER_ADMIN") {
      throw new ForbiddenException("Cannot modify super admin users");
    }

    if (data.email && data.email !== user.email) {
      const existing = await this.prisma.user.findUnique({
        where: { email: data.email },
      });

      if (existing) {
        throw new ConflictException("Email already exists");
      }
    }

    const updateData: any = {
      name: data.name,
      email: data.email,
      role: data.role,
      isActive: data.isActive,
    };

    if (data.password) {
      updateData.password = await bcrypt.hash(data.password, 10);
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        restaurantId: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  async deleteUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (user.role === "SUPER_ADMIN") {
      throw new ForbiddenException("Cannot delete super admin users");
    }

    return this.prisma.user.delete({
      where: { id: userId },
    });
  }

  // Permission Management
  async getUserPermissions(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        permissions: {
          select: { permission: true },
        },
      },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return {
      userId: user.id,
      role: user.role,
      permissions: user.permissions.map((p) => p.permission),
    };
  }

  async updateUserPermissions(userId: string, permissions: Permission[]) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    // Super admins always have all permissions
    if (user.role === "SUPER_ADMIN") {
      throw new BadRequestException("Cannot modify super admin permissions");
    }

    // Delete existing permissions
    await this.prisma.userPermission.deleteMany({
      where: { userId },
    });

    // Create new permissions
    if (permissions.length > 0) {
      await this.prisma.userPermission.createMany({
        data: permissions.map((permission) => ({
          userId,
          permission,
        })),
      });
    }

    return this.getUserPermissions(userId);
  }

  // Stripe Key Management
  async updateStripeKey(
    restaurantId: string,
    stripePublishableKey: string,
    stripeSecretKey: string,
  ) {
    // Validate Stripe key formats
    if (
      !stripePublishableKey.startsWith("pk_test_") &&
      !stripePublishableKey.startsWith("pk_live_")
    ) {
      throw new BadRequestException(
        "Invalid Stripe publishable key format. Must start with pk_test_ or pk_live_",
      );
    }

    if (
      !stripeSecretKey.startsWith("sk_test_") &&
      !stripeSecretKey.startsWith("sk_live_")
    ) {
      throw new BadRequestException(
        "Invalid Stripe secret key format. Must start with sk_test_ or sk_live_",
      );
    }

    // Validate both keys are from the same environment
    const isPublishableTest = stripePublishableKey.startsWith("pk_test_");
    const isSecretTest = stripeSecretKey.startsWith("sk_test_");

    if (isPublishableTest !== isSecretTest) {
      throw new BadRequestException(
        "Publishable and secret keys must be from the same environment (both test or both live)",
      );
    }

    // Encrypt the keys before storing
    const encryptedPublishableKey = encrypt(stripePublishableKey);
    const encryptedSecretKey = encrypt(stripeSecretKey);

    return this.prisma.restaurant.update({
      where: { id: restaurantId },
      data: {
        stripePublishableKey: encryptedPublishableKey,
        stripeSecretKey: encryptedSecretKey,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        stripeAccountId: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async removeStripeKey(restaurantId: string) {
    return this.prisma.restaurant.update({
      where: { id: restaurantId },
      data: {
        stripePublishableKey: null,
        stripeSecretKey: null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });
  }

  async getStripeKey(
    restaurantId: string,
  ): Promise<{ publishableKey: string | null; secretKey: string | null }> {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: {
        stripePublishableKey: true,
        stripeSecretKey: true,
      },
    });

    if (!restaurant?.stripeSecretKey || !restaurant?.stripePublishableKey) {
      return { publishableKey: null, secretKey: null };
    }

    // Decrypt and return the keys
    return {
      publishableKey: decrypt(restaurant.stripePublishableKey),
      secretKey: decrypt(restaurant.stripeSecretKey),
    };
  }

  async updateTipSettings(restaurantId: string, tipsEnabled: boolean) {
    return this.prisma.restaurant.update({
      where: { id: restaurantId },
      data: { tipsEnabled },
      select: {
        tipsEnabled: true,
      },
    });
  }

  // Fee Management
  async createFee(
    restaurantId: string,
    data: { title: string; amount: number; taxIds?: string[] },
  ) {
    const { title, amount, taxIds } = data;

    // Verify that all tax IDs belong to the restaurant
    if (taxIds && taxIds.length > 0) {
      const taxes = await this.prisma.tax.findMany({
        where: {
          id: { in: taxIds },
          restaurantId,
        },
      });

      if (taxes.length !== taxIds.length) {
        throw new BadRequestException("Some tax IDs are invalid");
      }
    }

    return this.prisma.fee.create({
      data: {
        title,
        amount,
        restaurantId,
        isActive: true,
        feeTaxes: taxIds
          ? {
              create: taxIds.map((taxId) => ({
                taxId,
              })),
            }
          : undefined,
      },
      include: {
        feeTaxes: {
          include: {
            tax: true,
          },
        },
      },
    });
  }

  async updateFee(
    feeId: string,
    data: {
      title?: string;
      amount?: number;
      taxIds?: string[];
      isActive?: boolean;
    },
  ) {
    const fee = await this.prisma.fee.findUnique({
      where: { id: feeId },
    });

    if (!fee) {
      throw new NotFoundException("Fee not found");
    }

    const { title, amount, taxIds, isActive } = data;

    // If updating tax IDs, verify they belong to the restaurant
    if (taxIds !== undefined) {
      if (taxIds.length > 0) {
        const taxes = await this.prisma.tax.findMany({
          where: {
            id: { in: taxIds },
            restaurantId: fee.restaurantId,
          },
        });

        if (taxes.length !== taxIds.length) {
          throw new BadRequestException("Some tax IDs are invalid");
        }
      }

      // Delete existing tax associations and create new ones
      await this.prisma.feeTax.deleteMany({
        where: { feeId },
      });

      if (taxIds.length > 0) {
        await this.prisma.feeTax.createMany({
          data: taxIds.map((taxId) => ({
            feeId,
            taxId,
          })),
        });
      }
    }

    return this.prisma.fee.update({
      where: { id: feeId },
      data: {
        title,
        amount: amount !== undefined ? amount : undefined,
        isActive,
      },
      include: {
        feeTaxes: {
          include: {
            tax: true,
          },
        },
      },
    });
  }

  async getFees(restaurantId: string) {
    return this.prisma.fee.findMany({
      where: { restaurantId },
      include: {
        feeTaxes: {
          include: {
            tax: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async deleteFee(feeId: string) {
    // Delete associated tax records first
    await this.prisma.feeTax.deleteMany({
      where: { feeId },
    });

    return this.prisma.fee.delete({
      where: { id: feeId },
    });
  }

  async getTaxes(restaurantId: string) {
    return this.prisma.tax.findMany({
      where: { restaurantId },
      orderBy: { name: "asc" },
    });
  }
}
