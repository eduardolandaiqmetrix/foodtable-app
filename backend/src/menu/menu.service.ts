import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class MenuService {
  constructor(private prisma: PrismaService) {}

  async getMenuByRestaurant(restaurantId: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundException("Restaurant not found");
    }

    const categories = await this.prisma.menuCategory.findMany({
      where: {
        restaurantId,
        isActive: true,
      },
      include: {
        menuItems: {
          where: {
            isAvailable: true,
          },
          include: {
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
            types: {
              include: {
                type: true,
              },
            },
          },
        },
      },
      orderBy: {
        displayOrder: "asc",
      },
    });

    return {
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        slug: restaurant.slug,
      },
      categories,
    };
  }

  async validateQrToken(restaurantId: string, qrToken: string) {
    const table = await this.prisma.table.findFirst({
      where: {
        restaurantId,
        qrToken,
      },
      include: {
        restaurant: true,
      },
    });

    if (!table) {
      throw new NotFoundException("Invalid QR code");
    }

    return table;
  }

  async getQueueEstimate(restaurantId: string) {
    // Count active orders (PENDING and PREPARING, but not SERVED or CANCELLED)
    const activeOrdersCount = await this.prisma.order.count({
      where: {
        restaurantId,
        status: {
          in: ["PENDING", "PREPARING"],
        },
        paid: false, // Don't count already paid orders in the queue
      },
    });

    console.log(
      "Active orders for restaurant",
      restaurantId,
      ":",
      activeOrdersCount,
    );

    // Calculate average time from order creation to ready
    const completedOrders = await this.prisma.order.findMany({
      where: {
        restaurantId,
        readyAt: { not: null },
      },
      select: {
        createdAt: true,
        readyAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 20,
    });

    let averagePrepTime = 15; // Default 15 minutes

    if (completedOrders.length > 0) {
      const prepTimes = completedOrders
        .filter((o) => o.createdAt && o.readyAt)
        .map((o) => {
          const diff =
            new Date(o.readyAt!).getTime() - new Date(o.createdAt).getTime();
          return diff / 1000 / 60; // Convert to minutes
        });

      if (prepTimes.length > 0) {
        const calculatedAverage =
          prepTimes.reduce((a, b) => a + b, 0) / prepTimes.length;
        // Use calculated average only if it's realistic (at least 5 minutes)
        // Otherwise use the default
        averagePrepTime = calculatedAverage >= 5 ? calculatedAverage : 15;
      }
    }

    // Calculate estimated time: each order ahead adds to the wait time
    // If there are active orders, multiply by number of orders
    const estimatedMinutes =
      activeOrdersCount > 0
        ? Math.round(activeOrdersCount * averagePrepTime)
        : Math.round(averagePrepTime);

    console.log("Queue Estimate Debug:", {
      activeOrdersCount,
      averagePrepTime,
      estimatedMinutes,
      completedOrdersCount: completedOrders.length,
    });

    return {
      estimatedMinutes,
      activeOrders: activeOrdersCount,
      message:
        activeOrdersCount === 0
          ? "Your order will be prepared right away!"
          : `${activeOrdersCount} order${activeOrdersCount > 1 ? "s" : ""} currently being prepared`,
    };
  }

  async getRestaurantTheme(restaurantId: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: {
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
        name: true,
        defaultLanguage: true,
      },
    });

    if (!restaurant) {
      throw new NotFoundException("Restaurant not found");
    }

    return restaurant;
  }

  async getMenuItem(id: string) {
    const menuItem = await this.prisma.menuItem.findUnique({
      where: { id },
      include: {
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
        types: {
          include: {
            type: true,
          },
        },
      },
    });

    if (!menuItem) {
      throw new NotFoundException("Menu item not found");
    }

    return menuItem;
  }

  // Sub-menu item management methods
  async getAllSubMenuItems(restaurantId: string) {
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

  async createSubMenuItem(data: {
    restaurantId: string;
    name: string;
    description?: string;
    price: number;
  }) {
    return this.prisma.subMenuItem.create({
      data: {
        restaurantId: data.restaurantId,
        name: data.name,
        description: data.description,
        price: data.price,
      },
    });
  }

  async updateSubMenuItem(
    id: string,
    data: {
      name?: string;
      description?: string;
      price?: number;
      isAvailable?: boolean;
    },
  ) {
    return this.prisma.subMenuItem.update({
      where: { id },
      data,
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

    if (relation) {
      return this.prisma.menuItemSubMenuItem.delete({
        where: { id: relation.id },
      });
    }
  }

  async getActiveFees(restaurantId: string) {
    return this.prisma.fee.findMany({
      where: {
        restaurantId,
        isActive: true,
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
}
