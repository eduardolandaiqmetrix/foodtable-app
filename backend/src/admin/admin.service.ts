import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { Decimal } from "@prisma/client/runtime/library";
import * as QRCode from "qrcode";
import * as bcrypt from "bcrypt";
import { encrypt, decrypt, maskStripeKey } from "../utils/encryption.util";
import { Permission, ROLE_DEFAULT_PERMISSIONS } from "../auth/permissions";
import { OrderGateway } from "../order/order.gateway";

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private orderGateway: OrderGateway,
  ) {}

  // Menu Categories
  async createCategory(restaurantId: string, data: any) {
    return this.prisma.menuCategory.create({
      data: {
        ...data,
        restaurantId,
      },
    });
  }

  async updateCategory(id: string, data: any) {
    return this.prisma.menuCategory.update({
      where: { id },
      data,
    });
  }

  async getCategories(restaurantId: string) {
    return this.prisma.menuCategory.findMany({
      where: { restaurantId },
      include: {
        menuItems: true,
      },
      orderBy: { displayOrder: "asc" },
    });
  }

  // Menu Items
  async createMenuItem(restaurantId: string, data: any) {
    const { taxIds, ...itemData } = data;

    const menuItem = await this.prisma.menuItem.create({
      data: {
        ...itemData,
        price: new Decimal(itemData.price),
        restaurantId,
      },
    });

    if (taxIds && taxIds.length > 0) {
      await this.prisma.menuItemTax.createMany({
        data: taxIds.map((taxId: string) => ({
          menuItemId: menuItem.id,
          taxId,
        })),
      });
    }

    return this.prisma.menuItem.findUnique({
      where: { id: menuItem.id },
      include: {
        taxes: {
          include: {
            tax: true,
          },
        },
      },
    });
  }

  async updateMenuItem(id: string, data: any) {
    const { taxIds, ...itemData } = data;

    const menuItem = await this.prisma.menuItem.update({
      where: { id },
      data: {
        ...itemData,
        price: itemData.price ? new Decimal(itemData.price) : undefined,
      },
    });

    if (taxIds) {
      await this.prisma.menuItemTax.deleteMany({
        where: { menuItemId: id },
      });

      if (taxIds.length > 0) {
        await this.prisma.menuItemTax.createMany({
          data: taxIds.map((taxId: string) => ({
            menuItemId: id,
            taxId,
          })),
        });
      }
    }

    return this.prisma.menuItem.findUnique({
      where: { id },
      include: {
        taxes: {
          include: {
            tax: true,
          },
        },
      },
    });
  }

  async getMenuItems(restaurantId: string) {
    return this.prisma.menuItem.findMany({
      where: { restaurantId },
      include: {
        category: true,
        taxes: {
          include: {
            tax: true,
          },
        },
        subMenuItems: {
          include: {
            subMenuItem: true,
          },
          orderBy: {
            displayOrder: "asc",
          },
        },
      },
    });
  }

  // Taxes
  async createTax(restaurantId: string, data: any) {
    return this.prisma.tax.create({
      data: {
        ...data,
        rate: new Decimal(data.rate),
        restaurantId,
      },
    });
  }

  async updateTax(id: string, data: any) {
    return this.prisma.tax.update({
      where: { id },
      data: {
        ...data,
        rate: data.rate ? new Decimal(data.rate) : undefined,
      },
    });
  }

  async getTaxes(restaurantId: string) {
    return this.prisma.tax.findMany({
      where: { restaurantId },
    });
  }

  // Fees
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
        amount: new Decimal(amount),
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
        amount: amount !== undefined ? new Decimal(amount) : undefined,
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

  // Tables
  async createTable(restaurantId: string, tableNumber: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    const qrToken = `qr-${restaurant.slug}-table-${tableNumber}-${Date.now()}`;

    return this.prisma.table.create({
      data: {
        restaurantId,
        tableNumber,
        qrToken,
      },
    });
  }

  async getTables(restaurantId: string) {
    return this.prisma.table.findMany({
      where: { restaurantId },
      orderBy: {
        tableNumber: "asc",
      },
    });
  }

  async generateQrCode(restaurantId: string, tableId: string) {
    const table = await this.prisma.table.findUnique({
      where: { id: tableId },
      include: { restaurant: true },
    });

    if (!table || table.restaurantId !== restaurantId) {
      throw new Error("Table not found");
    }

    const qrUrl = `${process.env.FRONTEND_URL}/r/${restaurantId}/t/${table.qrToken}`;
    const qrCodeDataUrl = await QRCode.toDataURL(qrUrl);

    return {
      table,
      qrUrl,
      qrCodeDataUrl,
    };
  }

  async getTableOrders(restaurantId: string, tableId: string) {
    const table = await this.prisma.table.findUnique({
      where: { id: tableId },
    });

    if (!table || table.restaurantId !== restaurantId) {
      throw new Error("Table not found");
    }

    return this.prisma.order.findMany({
      where: {
        tableId,
        restaurantId,
      },
      include: {
        orderItems: {
          include: {
            menuItem: true,
            taxes: true,
            subMenuItems: {
              include: {
                subMenuItem: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async updateTablePosition(
    tableId: string,
    gridX: number | null,
    gridY: number | null,
  ) {
    return this.prisma.table.update({
      where: { id: tableId },
      data: {
        gridX,
        gridY,
      },
    });
  }

  async updateRestaurantLayout(
    restaurantId: string,
    layoutGridWidth: number,
    layoutGridHeight: number,
  ) {
    return this.prisma.restaurant.update({
      where: { id: restaurantId },
      data: {
        layoutGridWidth,
        layoutGridHeight,
      },
    });
  }

  async getRestaurant(restaurantId: string) {
    return this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });
  }

  async upsertLayoutCell(
    restaurantId: string,
    gridX: number,
    gridY: number,
    cellType: string,
    tableId?: string,
    orientation?: string,
  ) {
    return this.prisma.layoutCell.upsert({
      where: {
        restaurantId_gridX_gridY: {
          restaurantId,
          gridX,
          gridY,
        },
      },
      update: {
        cellType: cellType as any,
        tableId,
        orientation,
      },
      create: {
        restaurantId,
        gridX,
        gridY,
        cellType: cellType as any,
        tableId,
        orientation,
      },
    });
  }

  async getLayoutCells(restaurantId: string) {
    return this.prisma.layoutCell.findMany({
      where: { restaurantId },
      include: {
        table: true,
      },
    });
  }

  async deleteLayoutCell(restaurantId: string, gridX: number, gridY: number) {
    return this.prisma.layoutCell.delete({
      where: {
        restaurantId_gridX_gridY: {
          restaurantId,
          gridX,
          gridY,
        },
      },
    });
  }

  // User Management (for restaurant admins)
  async getRestaurantUsers(restaurantId: string) {
    return this.prisma.user.findMany({
      where: { restaurantId },
      select: {
        id: true,
        email: true,
        name: true,
        middleName: true,
        lastName: true,
        phoneNumber: true,
        address: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        country: true,
        postalCode: true,
        latitude: true,
        longitude: true,
        profileImage: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async createRestaurantUser(
    restaurantId: string,
    data: {
      email: string;
      password: string;
      name: string;
      middleName?: string;
      lastName?: string;
      phoneNumber?: string;
      address?: string;
      addressLine1?: string;
      addressLine2?: string;
      city?: string;
      state?: string;
      country?: string;
      postalCode?: string;
      latitude?: number;
      longitude?: number;
      profileImage?: string;
      role: "USER";
    },
  ) {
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
        middleName: data.middleName,
        lastName: data.lastName,
        phoneNumber: data.phoneNumber,
        address: data.address,
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2,
        city: data.city,
        state: data.state,
        country: data.country,
        postalCode: data.postalCode,
        latitude: data.latitude,
        longitude: data.longitude,
        profileImage: data.profileImage,
        role: data.role,
        restaurantId,
      },
      select: {
        id: true,
        email: true,
        name: true,
        middleName: true,
        lastName: true,
        phoneNumber: true,
        address: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        country: true,
        postalCode: true,
        latitude: true,
        longitude: true,
        profileImage: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    // Assign default STAFF permissions for new USER
    const defaultPermissions = ROLE_DEFAULT_PERMISSIONS.STAFF;
    await this.prisma.userPermission.createMany({
      data: defaultPermissions.map((permission) => ({
        userId: user.id,
        permission: permission as any,
      })),
    });

    return user;
  }

  async updateRestaurantUser(
    restaurantId: string,
    userId: string,
    data: {
      name?: string;
      middleName?: string;
      lastName?: string;
      phoneNumber?: string;
      address?: string;
      addressLine1?: string;
      addressLine2?: string;
      city?: string;
      state?: string;
      country?: string;
      postalCode?: string;
      latitude?: number;
      longitude?: number;
      profileImage?: string;
      email?: string;
      role?: "USER";
      isActive?: boolean;
      password?: string;
    },
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.restaurantId !== restaurantId) {
      throw new NotFoundException("User not found");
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
      middleName: data.middleName,
      lastName: data.lastName,
      phoneNumber: data.phoneNumber,
      address: data.address,
      addressLine1: data.addressLine1,
      addressLine2: data.addressLine2,
      city: data.city,
      state: data.state,
      country: data.country,
      postalCode: data.postalCode,
      latitude: data.latitude,
      longitude: data.longitude,
      profileImage: data.profileImage,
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
        middleName: true,
        lastName: true,
        phoneNumber: true,
        address: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        country: true,
        postalCode: true,
        latitude: true,
        longitude: true,
        profileImage: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  async deleteRestaurantUser(restaurantId: string, userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.restaurantId !== restaurantId) {
      throw new NotFoundException("User not found");
    }

    return this.prisma.user.delete({
      where: { id: userId },
    });
  }

  // Permissions Management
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

  // Stripe Key Management (Restaurant Admin only)
  async updateRestaurantStripeKeys(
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

    // Validate both keys are from the same environment (test or live)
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
      },
    });
  }

  async removeRestaurantStripeKeys(restaurantId: string) {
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

  async getRestaurantStripeKeyStatus(restaurantId: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: {
        stripePublishableKey: true,
        stripeSecretKey: true,
      },
    });

    return {
      hasStripeKeys:
        !!restaurant?.stripeSecretKey && !!restaurant?.stripePublishableKey,
      publishableKeyMasked: restaurant?.stripePublishableKey
        ? maskStripeKey(decrypt(restaurant.stripePublishableKey))
        : null,
      secretKeyMasked: restaurant?.stripeSecretKey
        ? maskStripeKey(decrypt(restaurant.stripeSecretKey))
        : null,
    };
  }

  // Orders
  async markOrderAsPaid(
    orderId: string,
    paymentMethod: "CASH" | "CARD" | "STRIPE",
    cardIdentifier?: string,
  ) {
    const stack = new Error().stack;
    console.log(
      "[AdminService] markOrderAsPaid called for order:",
      orderId,
      "paymentMethod:",
      paymentMethod,
    );
    console.log("[AdminService] Call stack:", stack);

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        table: true,
      },
    });

    if (!order) {
      throw new NotFoundException("Order not found");
    }

    if (order.paid) {
      throw new BadRequestException("Order is already paid");
    }

    if (order.status === "CANCELLED") {
      throw new BadRequestException("Cannot mark a cancelled order as paid");
    }

    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        paid: true,
        status: "CLOSED",
        paymentMethod,
        stripePaymentIntentId:
          paymentMethod === "CARD" && cardIdentifier
            ? cardIdentifier
            : undefined,
      },
    });

    console.log(
      "[AdminService] Order updated, emitting payment notification...",
    );

    // Emit payment received notification
    await this.orderGateway.emitPaymentReceived(order.restaurantId, {
      orderId: order.id,
      tableNumber: order.table?.tableNumber || "unknown",
      amount: Number(order.total),
      timestamp: new Date(),
    });

    console.log("[AdminService] Payment notification emitted");

    return updatedOrder;
  }

  async assignOrder(
    orderId: string,
    userId: string | null,
    restaurantId: string,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException("Order not found");
    }

    if (order.restaurantId !== restaurantId) {
      throw new BadRequestException("Order does not belong to this restaurant");
    }

    // If userId is provided, verify the user exists and belongs to the restaurant
    if (userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new NotFoundException("User not found");
      }

      if (user.restaurantId !== restaurantId) {
        throw new BadRequestException(
          "User does not belong to this restaurant",
        );
      }
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data: {
        assignedToUserId: userId,
      },
      include: {
        assignedToUser: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        table: true,
        orderItems: {
          include: {
            menuItem: true,
            subMenuItems: {
              include: {
                subMenuItem: true,
              },
            },
          },
        },
      },
    });
  }

  async getRecentOrders(restaurantId: string) {
    return this.prisma.order.findMany({
      where: {
        restaurantId,
      },
      include: {
        assignedToUser: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        table: true,
        orderItems: {
          include: {
            menuItem: true,
            subMenuItems: {
              include: {
                subMenuItem: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 10,
    });
  }

  // Restaurant Theme
  async getRestaurantTheme(restaurantId: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: {
        id: true,
        name: true,
        primaryColor: true,
        secondaryColor: true,
        accentColor: true,
        errorColor: true,
        warningColor: true,
        infoColor: true,
        successColor: true,
        backgroundColor: true,
        surfaceColor: true,
        fontFamily: true,
        fontSize: true,
        h1Size: true,
        h2Size: true,
        h3Size: true,
        borderRadius: true,
        elevation: true,
        borderWidth: true,
        borderColor: true,
        logoUrl: true,
      },
    });

    if (!restaurant) {
      throw new NotFoundException("Restaurant not found");
    }

    return restaurant;
  }

  async updateRestaurantTheme(
    restaurantId: string,
    data: {
      primaryColor?: string;
      secondaryColor?: string;
      accentColor?: string;
      errorColor?: string;
      warningColor?: string;
      infoColor?: string;
      successColor?: string;
      backgroundColor?: string;
      surfaceColor?: string;
      fontFamily?: string;
      fontSize?: number;
      h1Size?: number;
      h2Size?: number;
      h3Size?: number;
      borderRadius?: number;
      elevation?: number;
      borderWidth?: number;
      borderColor?: string;
      logoUrl?: string;
    },
  ) {
    return this.prisma.restaurant.update({
      where: { id: restaurantId },
      data,
      select: {
        id: true,
        name: true,
        primaryColor: true,
        secondaryColor: true,
        accentColor: true,
        errorColor: true,
        warningColor: true,
        infoColor: true,
        successColor: true,
        backgroundColor: true,
        surfaceColor: true,
        fontFamily: true,
        fontSize: true,
        h1Size: true,
        h2Size: true,
        h3Size: true,
        borderRadius: true,
        elevation: true,
        borderWidth: true,
        borderColor: true,
        logoUrl: true,
      },
    });
  }

  async updateWarningThresholds(
    restaurantId: string,
    data: {
      warningThreshold1: number;
      warningThreshold2: number;
      warningThreshold3: number;
    },
  ) {
    return this.prisma.restaurant.update({
      where: { id: restaurantId },
      data,
      select: {
        warningThreshold1: true,
        warningThreshold2: true,
        warningThreshold3: true,
      },
    });
  }

  async updateDefaultLanguage(restaurantId: string, defaultLanguage: string) {
    return this.prisma.restaurant.update({
      where: { id: restaurantId },
      data: { defaultLanguage },
      select: {
        defaultLanguage: true,
      },
    });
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

  // Sub-menu Items Management
  async getSubMenuItems(restaurantId: string) {
    return this.prisma.subMenuItem.findMany({
      where: { restaurantId },
      include: {
        taxes: {
          include: {
            tax: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });
  }

  async createSubMenuItem(restaurantId: string, data: any) {
    const { taxIds, ...itemData } = data;

    const subMenuItem = await this.prisma.subMenuItem.create({
      data: {
        ...itemData,
        price: new Decimal(itemData.price),
        restaurantId,
      },
    });

    if (taxIds && taxIds.length > 0) {
      await this.prisma.subMenuItemTax.createMany({
        data: taxIds.map((taxId: string) => ({
          subMenuItemId: subMenuItem.id,
          taxId,
        })),
      });
    }

    return this.prisma.subMenuItem.findUnique({
      where: { id: subMenuItem.id },
      include: {
        taxes: {
          include: {
            tax: true,
          },
        },
      },
    });
  }

  async updateSubMenuItem(id: string, data: any) {
    const { taxIds, ...itemData } = data;

    const subMenuItem = await this.prisma.subMenuItem.update({
      where: { id },
      data: {
        ...itemData,
        price: itemData.price ? new Decimal(itemData.price) : undefined,
      },
    });

    if (taxIds !== undefined) {
      await this.prisma.subMenuItemTax.deleteMany({
        where: { subMenuItemId: id },
      });

      if (taxIds.length > 0) {
        await this.prisma.subMenuItemTax.createMany({
          data: taxIds.map((taxId: string) => ({
            subMenuItemId: id,
            taxId,
          })),
        });
      }
    }

    return this.prisma.subMenuItem.findUnique({
      where: { id },
      include: {
        taxes: {
          include: {
            tax: true,
          },
        },
      },
    });
  }

  async deleteSubMenuItem(id: string) {
    return this.prisma.subMenuItem.delete({
      where: { id },
    });
  }

  async attachSubMenuItemToMenuItem(
    menuItemId: string,
    subMenuItemId: string,
    isRequired = false,
    displayOrder = 0,
  ) {
    // Check if already attached
    const existing = await this.prisma.menuItemSubMenuItem.findFirst({
      where: {
        menuItemId,
        subMenuItemId,
      },
    });

    if (existing) {
      throw new ConflictException("Sub-menu item already attached");
    }

    return this.prisma.menuItemSubMenuItem.create({
      data: {
        menuItemId,
        subMenuItemId,
        isRequired,
        displayOrder,
      },
    });
  }

  async detachSubMenuItemFromMenuItem(
    menuItemId: string,
    subMenuItemId: string,
  ) {
    const relation = await this.prisma.menuItemSubMenuItem.findFirst({
      where: {
        menuItemId,
        subMenuItemId,
      },
    });

    if (!relation) {
      throw new NotFoundException(
        "Sub-menu item not attached to this menu item",
      );
    }

    return this.prisma.menuItemSubMenuItem.delete({
      where: { id: relation.id },
    });
  }

  async updateMenuItemSubMenuItem(
    menuItemId: string,
    subMenuItemIds: string[],
  ) {
    // Remove existing relationships
    await this.prisma.menuItemSubMenuItem.deleteMany({
      where: { menuItemId },
    });

    // Create new relationships
    if (subMenuItemIds && subMenuItemIds.length > 0) {
      await this.prisma.menuItemSubMenuItem.createMany({
        data: subMenuItemIds.map((subMenuItemId, index) => ({
          menuItemId,
          subMenuItemId,
          displayOrder: index,
          isRequired: false,
        })),
      });
    }

    return this.prisma.menuItem.findUnique({
      where: { id: menuItemId },
      include: {
        subMenuItems: {
          include: {
            subMenuItem: true,
          },
        },
      },
    });
  }

  // Menu Item Types (Tags like vegan, alcoholic, etc.)
  async getMenuItemTypes(restaurantId: string) {
    return this.prisma.menuItemType.findMany({
      where: { restaurantId },
      orderBy: { label: "asc" },
    });
  }

  async createMenuItemType(
    restaurantId: string,
    data: { name: string; label: string; icon?: string; color?: string },
  ) {
    // Check if type with this name already exists
    const existing = await this.prisma.menuItemType.findUnique({
      where: {
        restaurantId_name: {
          restaurantId,
          name: data.name,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        "Menu item type with this name already exists",
      );
    }

    return this.prisma.menuItemType.create({
      data: {
        ...data,
        restaurantId,
      },
    });
  }

  async updateMenuItemType(
    id: string,
    data: { label?: string; icon?: string; color?: string },
  ) {
    return this.prisma.menuItemType.update({
      where: { id },
      data,
    });
  }

  async deleteMenuItemType(id: string) {
    return this.prisma.menuItemType.delete({
      where: { id },
    });
  }

  async assignTypeToMenuItem(menuItemId: string, typeId: string) {
    // Check if already assigned
    const existing = await this.prisma.menuItemTypeAssignment.findUnique({
      where: {
        menuItemId_typeId: {
          menuItemId,
          typeId,
        },
      },
    });

    if (existing) {
      throw new ConflictException("Type already assigned to this menu item");
    }

    return this.prisma.menuItemTypeAssignment.create({
      data: {
        menuItemId,
        typeId,
      },
    });
  }

  async removeTypeFromMenuItem(menuItemId: string, typeId: string) {
    const assignment = await this.prisma.menuItemTypeAssignment.findUnique({
      where: {
        menuItemId_typeId: {
          menuItemId,
          typeId,
        },
      },
    });

    if (!assignment) {
      throw new NotFoundException("Type not assigned to this menu item");
    }

    return this.prisma.menuItemTypeAssignment.delete({
      where: { id: assignment.id },
    });
  }

  async updateMenuItemTypes(menuItemId: string, typeIds: string[]) {
    // Remove all existing type assignments
    await this.prisma.menuItemTypeAssignment.deleteMany({
      where: { menuItemId },
    });

    // Create new assignments
    if (typeIds && typeIds.length > 0) {
      await this.prisma.menuItemTypeAssignment.createMany({
        data: typeIds.map((typeId) => ({
          menuItemId,
          typeId,
        })),
      });
    }

    return this.prisma.menuItem.findUnique({
      where: { id: menuItemId },
      include: {
        types: {
          include: {
            type: true,
          },
        },
      },
    });
  }

  // Analytics & Reports
  async getAnalyticsOverview(
    restaurantId: string,
    startDate?: string,
    endDate?: string,
  ) {
    const where: any = {
      restaurantId,
      paid: true,
    };

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        where.createdAt.lte = endDateTime;
      }
    }

    const [totalOrders, totalRevenue, ordersByStatus] = await Promise.all([
      this.prisma.order.count({ where }),
      this.prisma.order.aggregate({
        where,
        _sum: { total: true },
      }),
      this.prisma.order.groupBy({
        by: ["status"],
        where,
        _count: true,
      }),
    ]);

    return {
      totalOrders,
      totalRevenue: totalRevenue._sum.total || 0,
      ordersByStatus: ordersByStatus.map((item) => ({
        status: item.status,
        count: item._count,
      })),
    };
  }

  async getSalesAnalytics(
    restaurantId: string,
    startDate?: string,
    endDate?: string,
    groupBy: "day" | "week" | "month" = "day",
  ) {
    const where: any = {
      restaurantId,
      paid: true,
    };

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        where.createdAt.lte = endDateTime;
      }
    }

    const orders = await this.prisma.order.findMany({
      where,
      select: {
        createdAt: true,
        total: true,
        subtotal: true,
        taxTotal: true,
      },
      orderBy: { createdAt: "asc" },
    });

    // Group orders by date
    const salesByDate = orders.reduce((acc, order) => {
      let dateKey: string;
      const date = new Date(order.createdAt);

      if (groupBy === "day") {
        dateKey = date.toISOString().split("T")[0];
      } else if (groupBy === "week") {
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        dateKey = weekStart.toISOString().split("T")[0];
      } else {
        // month
        dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      }

      if (!acc[dateKey]) {
        acc[dateKey] = {
          date: dateKey,
          revenue: new Decimal(0),
          orders: 0,
          subtotal: new Decimal(0),
          tax: new Decimal(0),
        };
      }

      acc[dateKey].revenue = acc[dateKey].revenue.add(order.total);
      acc[dateKey].subtotal = acc[dateKey].subtotal.add(order.subtotal);
      acc[dateKey].tax = acc[dateKey].tax.add(order.taxTotal);
      acc[dateKey].orders += 1;

      return acc;
    }, {});

    return Object.values(salesByDate).map((item: any) => ({
      date: item.date,
      revenue: item.revenue.toNumber(),
      orders: item.orders,
      subtotal: item.subtotal.toNumber(),
      tax: item.tax.toNumber(),
    }));
  }

  async getPaymentMethodsAnalytics(
    restaurantId: string,
    startDate?: string,
    endDate?: string,
  ) {
    const where: any = {
      restaurantId,
      paid: true,
    };

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        where.createdAt.lte = endDateTime;
      }
    }

    const paymentMethods = await this.prisma.order.groupBy({
      by: ["paymentMethod"],
      where,
      _count: true,
      _sum: { total: true },
    });

    return paymentMethods.map((item) => ({
      method: item.paymentMethod || "UNKNOWN",
      count: item._count,
      total: item._sum.total || 0,
    }));
  }

  async getOrderStatusAnalytics(
    restaurantId: string,
    startDate?: string,
    endDate?: string,
  ) {
    const where: any = {
      restaurantId,
    };

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        where.createdAt.lte = endDateTime;
      }
    }

    const orderStatus = await this.prisma.order.groupBy({
      by: ["status"],
      where,
      _count: true,
    });

    return orderStatus.map((item) => ({
      status: item.status,
      count: item._count,
    }));
  }

  async getTopItems(
    restaurantId: string,
    startDate?: string,
    endDate?: string,
    limit: number = 10,
  ) {
    const where: any = {
      order: {
        restaurantId,
        paid: true,
      },
    };

    if (startDate || endDate) {
      where.order.createdAt = {};
      if (startDate) {
        where.order.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        where.order.createdAt.lte = endDateTime;
      }
    }

    const topItems = await this.prisma.orderItem.groupBy({
      by: ["menuItemId"],
      where,
      _sum: { quantity: true },
      _count: true,
      orderBy: {
        _sum: { quantity: "desc" },
      },
      take: limit,
    });

    // Get menu item details
    const itemsWithDetails = await Promise.all(
      topItems.map(async (item) => {
        const menuItem = await this.prisma.menuItem.findUnique({
          where: { id: item.menuItemId },
          select: {
            id: true,
            name: true,
            price: true,
            category: {
              select: { name: true },
            },
          },
        });

        return {
          menuItemId: item.menuItemId,
          name: menuItem?.name || "Unknown",
          category: menuItem?.category?.name || "Unknown",
          price: menuItem?.price || 0,
          totalQuantity: item._sum.quantity || 0,
          orderCount: item._count,
        };
      }),
    );

    return itemsWithDetails;
  }

  async getInventoryAnalytics(restaurantId: string) {
    const menuItems = await this.prisma.menuItem.findMany({
      where: {
        restaurantId,
        stockQuantity: { not: null },
      },
      select: {
        id: true,
        name: true,
        stockQuantity: true,
        isAvailable: true,
        category: {
          select: { name: true },
        },
      },
      orderBy: { stockQuantity: "asc" },
    });

    return {
      items: menuItems,
      lowStock: menuItems.filter((item) => item.stockQuantity! < 10),
      outOfStock: menuItems.filter((item) => item.stockQuantity === 0),
      total: menuItems.length,
    };
  }

  async exportSalesCSV(
    restaurantId: string,
    startDate?: string,
    endDate?: string,
  ) {
    const where: any = {
      restaurantId,
      paid: true,
    };

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        where.createdAt.lte = endDateTime;
      }
    }

    const orders = await this.prisma.order.findMany({
      where,
      include: {
        table: true,
        orderItems: {
          include: {
            menuItem: {
              include: {
                category: true,
              },
            },
            taxes: {
              include: {
                tax: true,
              },
            },
            subMenuItems: {
              include: {
                subMenuItem: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    // Generate CSV header
    const headers = [
      "Order ID",
      "Date",
      "Time",
      "Table Number",
      "Customer Name",
      "Order Status",
      "Payment Method",
      "Item Name",
      "Item Category",
      "Quantity",
      "Unit Price",
      "Item Total",
      "Sub-Items",
      "Tax Name",
      "Tax Rate",
      "Tax Amount",
      "Order Subtotal",
      "Order Tax Total",
      "Order Total",
      "Paid",
      "Stripe Session ID",
    ];

    // Generate CSV rows
    const rows: string[][] = [];

    orders.forEach((order) => {
      const orderDate = new Date(order.createdAt);
      const date = orderDate.toISOString().split("T")[0];
      const time = orderDate.toTimeString().split(" ")[0];

      if (order.orderItems.length === 0) {
        // Order with no items
        rows.push([
          order.id,
          date,
          time,
          order.table.tableNumber,
          order.customerName || "N/A",
          order.status,
          order.paymentMethod || "N/A",
          "N/A",
          "N/A",
          "0",
          "0.00",
          "0.00",
          "",
          "",
          "",
          "0.00",
          order.subtotal.toString(),
          order.taxTotal.toString(),
          order.total.toString(),
          order.paid ? "Yes" : "No",
          order.stripeSessionId || "N/A",
        ]);
      } else {
        order.orderItems.forEach((item, itemIndex) => {
          const itemPrice = item.menuItem.price;
          const itemTotal = itemPrice.mul(item.quantity);

          // Calculate sub-items info
          const subItemsInfo = item.subMenuItems
            .map(
              (sub) =>
                `${sub.quantity}x ${sub.subMenuItem.name} ($${sub.subMenuItem.price})`,
            )
            .join("; ");

          // Get tax info
          const taxInfo =
            item.taxes.length > 0
              ? item.taxes
                  .map((t) => `${t.tax.name} (${t.tax.rate}%)`)
                  .join("; ")
              : "N/A";

          const taxRate =
            item.taxes.length > 0
              ? item.taxes.map((t) => t.tax.rate.toString()).join("; ")
              : "0";

          const taxAmount = item.taxes
            .reduce((sum, t) => sum.add(t.taxAmount), new Decimal(0))
            .toString();

          rows.push([
            order.id,
            date,
            time,
            order.table.tableNumber,
            order.customerName || "N/A",
            order.status,
            order.paymentMethod || "N/A",
            item.menuItem.name,
            item.menuItem.category?.name || "N/A",
            item.quantity.toString(),
            itemPrice.toString(),
            itemTotal.toString(),
            subItemsInfo || "None",
            taxInfo,
            taxRate,
            taxAmount,
            // Only show order totals on first item
            itemIndex === 0 ? order.subtotal.toString() : "",
            itemIndex === 0 ? order.taxTotal.toString() : "",
            itemIndex === 0 ? order.total.toString() : "",
            itemIndex === 0 ? (order.paid ? "Yes" : "No") : "",
            itemIndex === 0 ? order.stripeSessionId || "N/A" : "",
          ]);
        });
      }
    });

    // Convert to CSV format
    const escapeCsvValue = (value: string) => {
      if (value.includes(",") || value.includes('"') || value.includes("\n")) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    };

    const csvContent = [
      headers.map(escapeCsvValue).join(","),
      ...rows.map((row) => row.map(escapeCsvValue).join(",")),
    ].join("\n");

    return {
      csv: csvContent,
      filename: `sales-report-${startDate || "all"}-to-${endDate || "now"}.csv`,
      recordCount: orders.length,
    };
  }
}
