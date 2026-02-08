import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { Decimal } from "@prisma/client/runtime/library";

@Injectable()
export class OrderService {
  constructor(private prisma: PrismaService) {}

  async getOrCreateOrderForTable(tableId: string) {
    const table = await this.prisma.table.findUnique({
      where: { id: tableId },
      include: {
        orders: {
          where: {
            paid: false,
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
          take: 1,
        },
      },
    });

    if (!table) {
      throw new NotFoundException("Table not found");
    }

    // Return the most recent unpaid order if it exists
    if (table.orders.length > 0) {
      return table.orders[0];
    }

    // Create new order
    const newOrder = await this.prisma.order.create({
      data: {
        restaurantId: table.restaurantId,
        tableId: table.id,
        status: "PENDING",
        subtotal: 0,
        taxTotal: 0,
        total: 0,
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
    });

    return newOrder;
  }

  async createNewOrderForTable(tableId: string, customerName?: string, userId?: string) {
    const table = await this.prisma.table.findUnique({
      where: { id: tableId },
    });

    if (!table) {
      throw new NotFoundException("Table not found");
    }

    // Create new order
    const newOrder = await this.prisma.order.create({
      data: {
        restaurantId: table.restaurantId,
        tableId: table.id,
        customerName: customerName || undefined,
        assignedToUserId: userId || undefined,  // Auto-assign to creator
        status: "PENDING",
        subtotal: 0,
        taxTotal: 0,
        total: 0,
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
    });

    return newOrder;
  }

  async getTableInfo(tableId: string) {
    const table = await this.prisma.table.findUnique({
      where: { id: tableId },
    });

    if (!table) {
      throw new NotFoundException("Table not found");
    }

    return table;
  }

  async getTableOrders(tableId: string) {
    const table = await this.prisma.table.findUnique({
      where: { id: tableId },
    });

    if (!table) {
      throw new NotFoundException("Table not found");
    }

    return this.prisma.order.findMany({
      where: {
        tableId: tableId,
        paid: false,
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
        createdAt: "asc",
      },
    });
  }

  async addItemToOrder(
    orderId: string,
    menuItemId: string,
    quantity: number,
    notes?: string,
    allergies?: string,
    subMenuItems?: Array<{ subMenuItemId: string; quantity: number }>,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order || order.paid) {
      throw new BadRequestException("Cannot modify this order");
    }

    const menuItem = await this.prisma.menuItem.findUnique({
      where: { id: menuItemId },
      include: {
        taxes: {
          include: {
            tax: true,
          },
        },
      },
    });

    if (!menuItem || !menuItem.isAvailable) {
      throw new NotFoundException("Menu item not available");
    }

    // Check stock
    if (menuItem.stockQuantity !== null && menuItem.stockQuantity < quantity) {
      throw new BadRequestException("Insufficient stock");
    }

    // Fetch sub-menu items if provided
    let subMenuItemsData: any[] = [];
    let subMenuItemsTotal = 0;

    if (subMenuItems && subMenuItems.length > 0) {
      const subMenuItemIds = subMenuItems.map((si) => si.subMenuItemId);
      const fetchedSubMenuItems = await this.prisma.subMenuItem.findMany({
        where: {
          id: { in: subMenuItemIds },
          isAvailable: true,
        },
        include: {
          taxes: {
            include: {
              tax: true,
            },
          },
        },
      });

      subMenuItemsData = subMenuItems.map((si) => {
        const subMenuItem = fetchedSubMenuItems.find(
          (item) => item.id === si.subMenuItemId,
        );
        if (!subMenuItem) {
          throw new NotFoundException(
            `Sub-menu item ${si.subMenuItemId} not found`,
          );
        }
        const subItemPrice = Number(subMenuItem.price) * si.quantity * quantity;
        subMenuItemsTotal += subItemPrice;
        return {
          subMenuItem,
          quantity: si.quantity,
          price: Number(subMenuItem.price),
        };
      });
    }

    // Calculate prices
    const itemPrice = Number(menuItem.price) + subMenuItemsTotal / quantity;

    // Calculate base price and taxes properly based on inclusive/non-inclusive
    let basePrice = itemPrice;
    let itemSubtotal = 0;
    let itemTaxTotal = 0;

    // First, extract inclusive taxes from the price to get the true base price
    const inclusiveTaxes = menuItem.taxes.filter((mt) => mt.tax.isInclusive);
    if (inclusiveTaxes.length > 0) {
      // Calculate total inclusive tax rate
      const totalInclusiveRate = inclusiveTaxes.reduce(
        (sum, mt) => sum + Number(mt.tax.rate),
        0,
      );
      // Extract base price: price = basePrice * (1 + taxRate/100)
      const taxMultiplier = 1 + totalInclusiveRate / 100;
      basePrice = itemPrice / taxMultiplier;
    }

    itemSubtotal = basePrice * quantity;

    // Calculate all taxes (from both menu item and sub-items)
    const allTaxes = new Map<string, any>();

    // Add menu item taxes
    menuItem.taxes.forEach((mt) => {
      allTaxes.set(mt.tax.id, {
        taxId: mt.tax.id,
        taxName: mt.tax.name,
        taxRate: mt.tax.rate,
        isInclusive: mt.tax.isInclusive,
        baseAmount: itemPrice * quantity,
      });
    });

    // Add sub-item taxes
    subMenuItemsData.forEach((smd) => {
      if (smd.subMenuItem.taxes) {
        smd.subMenuItem.taxes.forEach((smt: any) => {
          const subItemAmount = Number(smd.price) * smd.quantity * quantity;
          const taxKey = smt.tax.id;

          if (allTaxes.has(taxKey)) {
            // Accumulate base amount for this tax
            const existing = allTaxes.get(taxKey);
            existing.baseAmount += subItemAmount;
          } else {
            // Add new tax from sub-item
            allTaxes.set(taxKey, {
              taxId: smt.tax.id,
              taxName: smt.tax.name,
              taxRate: smt.tax.rate,
              isInclusive: smt.tax.isInclusive,
              baseAmount: subItemAmount,
            });
          }
        });
      }
    });

    // Calculate tax amounts
    const taxCalculations = Array.from(allTaxes.values()).map((taxInfo) => {
      const taxRate = Number(taxInfo.taxRate);
      let taxAmount = 0;

      if (taxInfo.isInclusive) {
        // For inclusive tax, extract from the price
        const taxMultiplier = 1 + taxRate / 100;
        const baseWithoutTax = taxInfo.baseAmount / taxMultiplier;
        taxAmount = taxInfo.baseAmount - baseWithoutTax;
      } else {
        // For non-inclusive tax, calculate on base amount
        taxAmount = (taxInfo.baseAmount * taxRate) / 100;
      }

      itemTaxTotal += taxAmount;
      return {
        taxId: taxInfo.taxId,
        taxName: taxInfo.taxName,
        taxRate: new Decimal(taxInfo.taxRate),
        isInclusive: taxInfo.isInclusive,
        taxAmount: new Decimal(taxAmount),
      };
    });

    const itemTotal = itemSubtotal + itemTaxTotal;

    // Create order item with sub-menu items
    const orderItem = await this.prisma.orderItem.create({
      data: {
        orderId,
        menuItemId,
        quantity,
        itemPrice: new Decimal(Number(menuItem.price)),
        notes,
        allergies,
        subtotal: new Decimal(itemSubtotal),
        taxTotal: new Decimal(itemTaxTotal),
        total: new Decimal(itemTotal),
        taxes: {
          create: taxCalculations,
        },
        subMenuItems: {
          create: subMenuItemsData.map((smd) => ({
            subMenuItemId: smd.subMenuItem.id,
            quantity: smd.quantity,
            price: new Decimal(smd.price),
            subMenuItemName: smd.subMenuItem.name,
          })),
        },
      },
      include: {
        menuItem: true,
        taxes: true,
        subMenuItems: {
          include: {
            subMenuItem: true,
          },
        },
      },
    });

    // Update order totals
    const allOrderItems = await this.prisma.orderItem.findMany({
      where: { orderId },
    });

    const orderSubtotal = allOrderItems.reduce(
      (sum, item) => sum + Number(item.subtotal),
      0,
    );
    const orderTaxTotal = allOrderItems.reduce(
      (sum, item) => sum + Number(item.taxTotal),
      0,
    );
    const orderTotal = orderSubtotal + orderTaxTotal;

    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        subtotal: new Decimal(orderSubtotal),
        taxTotal: new Decimal(orderTaxTotal),
        total: new Decimal(orderTotal),
      },
      include: {
        orderItems: {
          include: {
            menuItem: true,
            taxes: true,
          },
        },
      },
    });

    // Update stock
    if (menuItem.stockQuantity !== null) {
      await this.prisma.menuItem.update({
        where: { id: menuItemId },
        data: {
          stockQuantity: menuItem.stockQuantity - quantity,
        },
      });
    }

    return { orderItem, order: updatedOrder };
  }

  async getOrder(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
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
        table: true,
      },
    });

    if (!order) {
      throw new NotFoundException("Order not found");
    }

    return order;
  }

  async removeOrderItem(orderItemId: string, quantityToRemove?: number) {
    // Get the order item with order info
    const orderItem = await this.prisma.orderItem.findUnique({
      where: { id: orderItemId },
      include: {
        order: true,
        menuItem: true,
        taxes: true,
      },
    });

    if (!orderItem) {
      throw new NotFoundException("Order item not found");
    }

    // Check if order is paid
    if (orderItem.order.paid) {
      throw new BadRequestException("Cannot remove items from a paid order");
    }

    // Default to removing all if not specified
    const qtyToRemove = quantityToRemove || orderItem.quantity;

    // Validate quantity
    if (qtyToRemove <= 0 || qtyToRemove > orderItem.quantity) {
      throw new BadRequestException("Invalid quantity to remove");
    }

    // Restore stock if tracked
    if (orderItem.menuItem.stockQuantity !== null) {
      await this.prisma.menuItem.update({
        where: { id: orderItem.menuItemId },
        data: {
          stockQuantity: orderItem.menuItem.stockQuantity + qtyToRemove,
        },
      });
    }

    // If removing all, delete the order item
    if (qtyToRemove >= orderItem.quantity) {
      await this.prisma.orderItem.delete({
        where: { id: orderItemId },
      });
    } else {
      // Partial removal - update quantity and recalculate
      const newQuantity = orderItem.quantity - qtyToRemove;
      const itemPrice = Number(orderItem.itemPrice);
      const newSubtotal = itemPrice * newQuantity;

      // Recalculate taxes for new quantity
      let newTaxTotal = 0;
      const taxUpdates = orderItem.taxes.map((taxItem) => {
        const taxRate = Number(taxItem.taxRate);
        const taxAmount = (newSubtotal * taxRate) / 100;
        newTaxTotal += taxAmount;
        return {
          where: { id: taxItem.id },
          data: { taxAmount: new Decimal(taxAmount) },
        };
      });

      // Update order item with new quantity and totals
      await this.prisma.orderItem.update({
        where: { id: orderItemId },
        data: {
          quantity: newQuantity,
          subtotal: new Decimal(newSubtotal),
          taxTotal: new Decimal(newTaxTotal),
          total: new Decimal(newSubtotal + newTaxTotal),
        },
      });

      // Update each tax record
      for (const taxUpdate of taxUpdates) {
        await this.prisma.orderItemTax.update(taxUpdate);
      }
    }

    // Recalculate order totals
    const remainingItems = await this.prisma.orderItem.findMany({
      where: { orderId: orderItem.orderId },
    });

    const orderSubtotal = remainingItems.reduce(
      (sum, item) => sum + Number(item.subtotal),
      0,
    );
    const orderTaxTotal = remainingItems.reduce(
      (sum, item) => sum + Number(item.taxTotal),
      0,
    );
    const orderTotal = orderSubtotal + orderTaxTotal;

    // Update order totals
    const updatedOrder = await this.prisma.order.update({
      where: { id: orderItem.orderId },
      data: {
        subtotal: new Decimal(orderSubtotal),
        taxTotal: new Decimal(orderTaxTotal),
        total: new Decimal(orderTotal),
      },
      include: {
        orderItems: {
          include: {
            menuItem: true,
            taxes: true,
          },
        },
        table: true,
      },
    });

    return updatedOrder;
  }

  async updateOrderStatus(orderId: string, status: string) {
    const updateData: any = { status: status as any };

    // Track timestamps for estimation
    if (status === "PREPARING") {
      updateData.preparedAt = new Date();
    } else if (status === "READY") {
      updateData.readyAt = new Date();
    }

    const order = await this.prisma.order.update({
      where: { id: orderId },
      data: updateData,
      include: {
        orderItems: {
          include: {
            menuItem: true,
          },
        },
        table: true,
      },
    });

    return order;
  }

  async getEstimatedWaitTime(restaurantId: string, orderId: string) {
    // Get the current order
    const currentOrder = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        orderItems: {
          include: {
            menuItem: true,
          },
        },
      },
    });

    if (!currentOrder) {
      throw new NotFoundException("Order not found");
    }

    // If already ready or served, no wait time
    if (
      currentOrder.status === "READY" ||
      currentOrder.status === "SERVED" ||
      currentOrder.status === "CLOSED"
    ) {
      return { estimatedMinutes: 0, status: currentOrder.status };
    }

    // Calculate average preparation time from completed orders
    const completedOrders = await this.prisma.order.findMany({
      where: {
        restaurantId,
        preparedAt: { not: null },
        readyAt: { not: null },
      },
      select: {
        preparedAt: true,
        readyAt: true,
        orderItems: {
          select: {
            quantity: true,
            menuItem: {
              select: {
                preparationSpeed: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 20, // Last 20 completed orders
    });

    let averagePrepTime = 15; // Default 15 minutes

    if (completedOrders.length > 0) {
      const prepTimes = completedOrders
        .filter((o) => o.preparedAt && o.readyAt)
        .map((o) => {
          const diff =
            new Date(o.readyAt!).getTime() - new Date(o.preparedAt!).getTime();
          return diff / 1000 / 60; // Convert to minutes
        });

      if (prepTimes.length > 0) {
        averagePrepTime =
          prepTimes.reduce((a, b) => a + b, 0) / prepTimes.length;
      }
    }

    // Adjust based on preparation speed of items
    const hasSlowItems = currentOrder.orderItems.some(
      (item) => item.menuItem.preparationSpeed === "SLOW",
    );
    const hasFastItems = currentOrder.orderItems.every(
      (item) => item.menuItem.preparationSpeed === "FAST",
    );

    if (hasSlowItems) {
      averagePrepTime *= 1.3; // 30% longer for slow items
    } else if (hasFastItems) {
      averagePrepTime *= 0.7; // 30% faster for all fast items
    }

    // Count orders ahead in queue
    const ordersAhead = await this.prisma.order.count({
      where: {
        restaurantId,
        status: {
          in: ["PENDING", "PREPARING"],
        },
        createdAt: {
          lt: currentOrder.createdAt,
        },
      },
    });

    // If order is preparing, use base time. If pending, add queue time
    let estimatedMinutes = Math.round(averagePrepTime);

    if (currentOrder.status === "PENDING") {
      // Add time for orders ahead
      estimatedMinutes += ordersAhead * Math.round(averagePrepTime * 0.5);
    } else if (currentOrder.status === "PREPARING" && currentOrder.preparedAt) {
      // Calculate remaining time based on when it started
      const elapsedMinutes =
        (new Date().getTime() - new Date(currentOrder.preparedAt).getTime()) /
        1000 /
        60;
      estimatedMinutes = Math.max(
        0,
        Math.round(averagePrepTime - elapsedMinutes),
      );
    }

    return {
      estimatedMinutes,
      status: currentOrder.status,
      ordersAhead,
    };
  }

  async payMultipleOrders(orderIds: string[]) {
    if (!orderIds || orderIds.length === 0) {
      throw new BadRequestException("No orders specified");
    }

    // Get all orders to validate they belong to the same table and are unpaid
    const orders = await this.prisma.order.findMany({
      where: {
        id: { in: orderIds },
      },
      include: {
        orderItems: {
          include: {
            menuItem: true,
            taxes: true,
          },
        },
      },
    });

    if (orders.length !== orderIds.length) {
      throw new NotFoundException("Some orders not found");
    }

    // Validate all orders belong to same table
    const tableIds = [...new Set(orders.map((o) => o.tableId))];
    if (tableIds.length > 1) {
      throw new BadRequestException("All orders must belong to the same table");
    }

    // Validate all orders are unpaid
    const paidOrders = orders.filter((o) => o.paid);
    if (paidOrders.length > 0) {
      throw new BadRequestException("Some orders are already paid");
    }

    // Calculate combined total
    const combinedSubtotal = orders.reduce(
      (sum, order) => sum.add(order.subtotal),
      new Decimal(0),
    );
    const combinedTaxTotal = orders.reduce(
      (sum, order) => sum.add(order.taxTotal),
      new Decimal(0),
    );
    const combinedTotal = orders.reduce(
      (sum, order) => sum.add(order.total),
      new Decimal(0),
    );

    return {
      orders,
      combinedSubtotal: combinedSubtotal.toNumber(),
      combinedTaxTotal: combinedTaxTotal.toNumber(),
      combinedTotal: combinedTotal.toNumber(),
      orderCount: orders.length,
    };
  }

  async markOrdersAsPaid(orderIds: string[], stripeSessionId?: string) {
    return this.prisma.$transaction(
      orderIds.map((orderId) =>
        this.prisma.order.update({
          where: { id: orderId },
          data: {
            paid: true,
            stripeSessionId: stripeSessionId,
          },
        }),
      ),
    );
  }

  async getPreviousOrders(
    restaurantId: string,
    page: number = 1,
    limit: number = 20,
    tableNumber?: string,
    startDate?: string,
    endDate?: string,
  ) {
    const skip = (page - 1) * limit;

    const where: any = {
      table: {
        restaurantId,
      },
    };

    // Add table filter
    if (tableNumber) {
      where.table.tableNumber = tableNumber;
    }

    // Add date range filter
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

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: {
          table: true,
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
        skip,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      orders,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async cancelOrder(orderId: string) {
    // Check if order exists
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        table: true,
        orderItems: {
          include: {
            menuItem: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException("Order not found");
    }

    // Only unpaid orders can be cancelled
    if (order.paid) {
      throw new BadRequestException("Cannot cancel a paid order");
    }

    // Update order status to CANCELLED
    const cancelledOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: "CANCELLED",
      },
      include: {
        table: true,
        orderItems: {
          include: {
            menuItem: true,
          },
        },
      },
    });

    return cancelledOrder;
  }
}
