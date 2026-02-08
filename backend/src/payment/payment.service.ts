import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import Stripe from "stripe";
import { decrypt } from "../utils/encryption.util";
import { OrderGateway } from "../order/order.gateway";

@Injectable()
export class PaymentService {
  constructor(
    private prisma: PrismaService,
    private orderGateway: OrderGateway,
  ) {}

  private getStripeInstance(secretKey: string): Stripe {
    return new Stripe(secretKey, {
      apiVersion: "2023-10-16",
    });
  }

  async createCheckoutSession(orderId: string, tipAmount?: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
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
        table: true,
        restaurant: {
          select: {
            id: true,
            name: true,
            stripeSecretKey: true,
            tipsEnabled: true,
          },
        },
      },
    });

    if (!order || order.paid) {
      throw new BadRequestException("Invalid order");
    }

    if (order.status !== "SERVED") {
      throw new BadRequestException(
        "Order must be served before payment can be processed",
      );
    }

    // Check if restaurant has Stripe keys configured
    if (!order.restaurant.stripeSecretKey) {
      throw new BadRequestException(
        "Payment is not available. Please contact the staff to complete your payment.",
      );
    }

    // Validate tip amount if provided
    const validatedTipAmount =
      tipAmount && order.restaurant.tipsEnabled && tipAmount >= 0
        ? tipAmount
        : 0;

    // Fetch active fees for the restaurant
    const fees = await this.prisma.fee.findMany({
      where: {
        restaurantId: order.restaurantId,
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

    // Decrypt and use restaurant-specific Stripe key
    const stripeSecretKey = decrypt(order.restaurant.stripeSecretKey);
    const stripe = this.getStripeInstance(stripeSecretKey);

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
      order.orderItems.map((item) => {
        // Build item name with sub-items
        let itemName = item.menuItem.name;
        if (item.subMenuItems && item.subMenuItems.length > 0) {
          const subItemNames = item.subMenuItems
            .map((si) => `+ ${si.subMenuItem.name}`)
            .join(", ");
          itemName = `${itemName} (${subItemNames})`;
        }

        // Use subtotal which includes base price + sub-items (before tax)
        return {
          price_data: {
            currency: "usd",
            product_data: {
              name: itemName,
              description: item.menuItem.description || undefined,
            },
            unit_amount: Math.round(
              (Number(item.subtotal) / item.quantity) * 100,
            ),
          },
          quantity: item.quantity,
        };
      });

    // Add tax as a separate line item
    if (Number(order.taxTotal) > 0) {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: {
            name: "Taxes",
          },
          unit_amount: Math.round(Number(order.taxTotal) * 100),
        },
        quantity: 1,
      });
    }

    // Calculate and add fees with their taxes
    let feesTotal = 0;
    fees.forEach((fee) => {
      const feeAmount = Number(fee.amount);
      let feeTaxAmount = 0;

      // Calculate taxes on this fee
      fee.feeTaxes.forEach((feeTax) => {
        feeTaxAmount += (feeAmount * Number(feeTax.tax.rate)) / 100;
      });

      const feeWithTax = feeAmount + feeTaxAmount;
      feesTotal += feeWithTax;

      // Add fee line item with tax included
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: {
            name: fee.title,
            description:
              fee.feeTaxes.length > 0
                ? `Includes ${fee.feeTaxes.map((ft) => `${ft.tax.name} (${ft.tax.rate}%)`).join(", ")}`
                : undefined,
          },
          unit_amount: Math.round(feeWithTax * 100),
        },
        quantity: 1,
      });
    });

    // Add tip as a separate line item if provided
    if (validatedTipAmount > 0) {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: {
            name: "Tip",
          },
          unit_amount: Math.round(validatedTipAmount * 100),
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      line_items: lineItems,
      mode: "payment",
      success_url: `${process.env.FRONTEND_URL}/en/r/${order.restaurantId}/t/${order.table.qrToken}/payment-success?orderIds=${orderId}`,
      cancel_url: `${process.env.FRONTEND_URL}/en/r/${order.restaurantId}/t/${order.table.qrToken}/orders`,
      metadata: {
        orderId: order.id,
        restaurantId: order.restaurantId,
        tipAmount: validatedTipAmount.toString(),
        feesTotal: feesTotal.toString(),
      },
    });

    // Save session ID, tip amount, and updated total
    await this.prisma.order.update({
      where: { id: orderId },
      data: {
        stripeSessionId: session.id,
        tipAmount: validatedTipAmount,
        total:
          Number(order.subtotal) +
          Number(order.taxTotal) +
          feesTotal +
          validatedTipAmount,
      },
    });

    return {
      sessionId: session.id,
      url: session.url,
    };
  }

  async createBulkCheckoutSession(orderIds: string[], tipAmount?: number) {
    const orders = await this.prisma.order.findMany({
      where: {
        id: { in: orderIds },
      },
      include: {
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
        table: true,
        restaurant: {
          select: {
            id: true,
            name: true,
            stripeSecretKey: true,
            tipsEnabled: true,
          },
        },
      },
    });

    if (orders.length !== orderIds.length) {
      throw new BadRequestException("Some orders not found");
    }

    if (orders.some((o) => o.paid)) {
      throw new BadRequestException("Some orders are already paid");
    }

    if (orders.some((o) => o.status !== "SERVED")) {
      throw new BadRequestException(
        "All orders must be served before payment can be processed",
      );
    }

    // Validate all orders belong to same table and restaurant
    const tableIds = [...new Set(orders.map((o) => o.tableId))];
    const restaurantIds = [...new Set(orders.map((o) => o.restaurantId))];

    if (tableIds.length > 1 || restaurantIds.length > 1) {
      throw new BadRequestException(
        "All orders must belong to the same table and restaurant",
      );
    }

    // Check if restaurant has Stripe keys configured
    if (!orders[0].restaurant.stripeSecretKey) {
      throw new BadRequestException(
        "Payment is not available. Please contact the staff to complete your payment.",
      );
    }

    // Validate tip amount if provided
    const validatedTipAmount =
      tipAmount && orders[0].restaurant.tipsEnabled && tipAmount >= 0
        ? tipAmount
        : 0;

    // Fetch active fees for the restaurant
    const fees = await this.prisma.fee.findMany({
      where: {
        restaurantId: orders[0].restaurantId,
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

    // Decrypt and use restaurant-specific Stripe key
    const stripeSecretKey = decrypt(orders[0].restaurant.stripeSecretKey);
    const stripe = this.getStripeInstance(stripeSecretKey);

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];

    // Add all order items
    orders.forEach((order, orderIndex) => {
      order.orderItems.forEach((item) => {
        // Build item name with sub-items
        let itemName = item.menuItem.name;
        if (item.subMenuItems && item.subMenuItems.length > 0) {
          const subItemNames = item.subMenuItems
            .map((si) => `+ ${si.subMenuItem.name}`)
            .join(", ");
          itemName = `${itemName} (${subItemNames})`;
        }

        lineItems.push({
          price_data: {
            currency: "usd",
            product_data: {
              name: `${itemName} (Order #${orderIndex + 1})`,
              description: item.menuItem.description || undefined,
            },
            unit_amount: Math.round(
              (Number(item.subtotal) / item.quantity) * 100,
            ),
          },
          quantity: item.quantity,
        });
      });
    });

    // Add combined taxes
    const totalTax = orders.reduce(
      (sum, order) => sum + Number(order.taxTotal),
      0,
    );
    if (totalTax > 0) {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: {
            name: "Taxes (All Orders)",
          },
          unit_amount: Math.round(totalTax * 100),
        },
        quantity: 1,
      });
    }

    // Calculate and add fees with their taxes
    let feesTotal = 0;
    fees.forEach((fee) => {
      const feeAmount = Number(fee.amount);
      let feeTaxAmount = 0;

      // Calculate taxes on this fee
      fee.feeTaxes.forEach((feeTax) => {
        feeTaxAmount += (feeAmount * Number(feeTax.tax.rate)) / 100;
      });

      const feeWithTax = feeAmount + feeTaxAmount;
      feesTotal += feeWithTax;

      // Add fee line item with tax included
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: {
            name: fee.title,
            description:
              fee.feeTaxes.length > 0
                ? `Includes ${fee.feeTaxes.map((ft) => `${ft.tax.name} (${ft.tax.rate}%)`).join(", ")}`
                : undefined,
          },
          unit_amount: Math.round(feeWithTax * 100),
        },
        quantity: 1,
      });
    });

    // Add tip as a separate line item if provided
    if (validatedTipAmount > 0) {
      lineItems.push({
        price_data: {
          currency: "usd",
          product_data: {
            name: "Tip",
          },
          unit_amount: Math.round(validatedTipAmount * 100),
        },
        quantity: 1,
      });
    }

    const totalBeforeTip = orders.reduce(
      (sum, order) => sum + Number(order.total),
      0,
    );

    const session = await stripe.checkout.sessions.create({
      line_items: lineItems,
      mode: "payment",
      success_url: `${process.env.FRONTEND_URL}/en/r/${orders[0].restaurantId}/t/${orders[0].table.qrToken}/payment-success?orderIds=${orderIds.join(",")}`,
      cancel_url: `${process.env.FRONTEND_URL}/en/r/${orders[0].restaurantId}/t/${orders[0].table.qrToken}/orders`,
      metadata: {
        orderIds: orderIds.join(","),
        restaurantId: orders[0].restaurantId,
        tableId: orders[0].tableId,
        bulkPayment: "true",
        tipAmount: validatedTipAmount.toString(),
        feesTotal: feesTotal.toString(),
      },
    });

    // Distribute tip and fees across orders proportionally
    const tipPerOrder =
      validatedTipAmount > 0 && orders.length > 0
        ? validatedTipAmount / orders.length
        : 0;
    const feesPerOrder =
      feesTotal > 0 && orders.length > 0 ? feesTotal / orders.length : 0;

    // Save session ID, tip amount, and fees to all orders
    await this.prisma.$transaction(
      orders.map((order) =>
        this.prisma.order.update({
          where: { id: order.id },
          data: {
            stripeSessionId: session.id,
            tipAmount: tipPerOrder,
            total:
              Number(order.subtotal) +
              Number(order.taxTotal) +
              feesPerOrder +
              tipPerOrder,
          },
        }),
      ),
    );

    return {
      sessionId: session.id,
      url: session.url,
      orderCount: orders.length,
      totalAmount: totalBeforeTip + feesTotal + validatedTipAmount,
    };
  }

  async confirmPayment(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        restaurant: {
          select: {
            stripeSecretKey: true,
          },
        },
        table: true,
      },
    });

    if (!order) {
      throw new BadRequestException("Order not found");
    }

    if (order.paid) {
      // Already paid, return without emitting notification
      return { message: "Order already paid", paid: true };
    }

    // Get payment intent ID from Stripe session
    let stripePaymentIntentId: string | null = null;
    if (order.stripeSessionId && order.restaurant.stripeSecretKey) {
      try {
        const stripeSecretKey = decrypt(order.restaurant.stripeSecretKey);
        const stripe = this.getStripeInstance(stripeSecretKey);
        const session = await stripe.checkout.sessions.retrieve(
          order.stripeSessionId,
        );
        stripePaymentIntentId = session.payment_intent as string;
      } catch (error) {
        console.error("Failed to retrieve Stripe session:", error);
      }
    }

    // Use updateMany with a where condition to ensure atomic update
    // This prevents race conditions from duplicate requests
    const updateResult = await this.prisma.order.updateMany({
      where: {
        id: orderId,
        paid: false, // Only update if not already paid
      },
      data: {
        paid: true,
        status: "CLOSED",
        paymentMethod: "STRIPE",
        stripePaymentIntentId,
      },
    });

    // If no rows were updated, the order was already paid by another request
    if (updateResult.count === 0) {
      return { message: "Order already paid", paid: true };
    }

    // Only emit notification if we successfully updated the order
    await this.orderGateway.emitPaymentReceived(order.restaurantId, {
      orderId: order.id,
      tableNumber: order.table.tableNumber,
      amount: Number(order.total),
      timestamp: new Date(),
    });

    return { message: "Payment confirmed", paid: true };
  }

  async confirmBulkPayment(orderIds: string[]) {
    const orders = await this.prisma.order.findMany({
      where: {
        id: { in: orderIds },
      },
      include: {
        restaurant: {
          select: {
            stripeSecretKey: true,
          },
        },
        table: true,
      },
    });

    if (orders.length !== orderIds.length) {
      throw new BadRequestException("Some orders not found");
    }

    const alreadyPaidCount = orders.filter((o) => o.paid).length;
    const ordersToPay = orders.filter((o) => !o.paid);

    if (ordersToPay.length === 0) {
      // All orders already paid, return without emitting notification
      return {
        message: "All orders already paid",
        paid: true,
        confirmedCount: 0,
        alreadyPaidCount,
        totalOrders: orders.length,
      };
    }

    if (ordersToPay.length > 0) {
      // Get payment intent ID from Stripe session (if available)
      let stripePaymentIntentId: string | null = null;
      const firstOrder = ordersToPay[0];
      if (
        firstOrder?.stripeSessionId &&
        firstOrder.restaurant.stripeSecretKey
      ) {
        try {
          const stripeSecretKey = decrypt(
            firstOrder.restaurant.stripeSecretKey,
          );
          const stripe = this.getStripeInstance(stripeSecretKey);
          const session = await stripe.checkout.sessions.retrieve(
            firstOrder.stripeSessionId,
          );
          stripePaymentIntentId = session.payment_intent as string;
        } catch (error) {
          console.error("Failed to retrieve Stripe session:", error);
        }
      }

      // Use updateMany for atomic updates to prevent race conditions
      const updateResult = await this.prisma.order.updateMany({
        where: {
          id: { in: ordersToPay.map((o) => o.id) },
          paid: false, // Only update if not already paid
        },
        data: {
          paid: true,
          status: "CLOSED",
          paymentMethod: "STRIPE",
          stripePaymentIntentId,
        },
      });

      // Only emit notification if we successfully updated at least one order
      if (updateResult.count > 0) {
        const firstOrder = ordersToPay[0];
        const totalAmount = ordersToPay.reduce(
          (sum, order) => sum + Number(order.total),
          0,
        );
        await this.orderGateway.emitPaymentReceived(firstOrder.restaurantId, {
          orderId: orderIds[0],
          orderIds: orderIds,
          tableNumber: firstOrder.table.tableNumber,
          amount: totalAmount,
          timestamp: new Date(),
        });
      }
    }

    return {
      message: "Bulk payment confirmed",
      paid: true,
      confirmedCount: ordersToPay.length,
      alreadyPaidCount,
      totalOrders: orders.length,
    };
  }
  async markCashPayment(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        table: true,
      },
    });

    if (!order) {
      throw new BadRequestException("Order not found");
    }

    if (order.paid) {
      return { message: "Order already paid", paid: true };
    }

    // Mark order as paid with cash
    await this.prisma.order.update({
      where: { id: orderId },
      data: {
        paid: true,
        status: "CLOSED",
        paymentMethod: "CASH",
      },
    });

    // Emit payment notification
    await this.orderGateway.emitPaymentReceived(order.restaurantId, {
      orderId: order.id,
      tableNumber: order.table.tableNumber,
      amount: Number(order.total),
      timestamp: new Date(),
    });

    return { message: "Cash payment recorded", paid: true };
  }

  async markCashBulkPayment(orderIds: string[]) {
    const orders = await this.prisma.order.findMany({
      where: {
        id: { in: orderIds },
      },
      include: {
        table: true,
      },
    });

    if (orders.length !== orderIds.length) {
      throw new BadRequestException("Some orders not found");
    }

    const alreadyPaidCount = orders.filter((o) => o.paid).length;
    const ordersToPay = orders.filter((o) => !o.paid);

    if (ordersToPay.length > 0) {
      // Mark all unpaid orders as paid with cash
      await this.prisma.$transaction(
        ordersToPay.map((order) =>
          this.prisma.order.update({
            where: { id: order.id },
            data: {
              paid: true,
              status: "CLOSED",
              paymentMethod: "CASH",
            },
          }),
        ),
      );

      // Emit payment notification for bulk cash payment
      const firstOrder = ordersToPay[0];
      const totalAmount = ordersToPay.reduce(
        (sum, order) => sum + Number(order.total),
        0,
      );
      await this.orderGateway.emitPaymentReceived(firstOrder.restaurantId, {
        orderId: orderIds[0],
        orderIds: orderIds,
        tableNumber: firstOrder.table.tableNumber,
        amount: totalAmount,
        timestamp: new Date(),
      });
    }

    return {
      message: "Bulk cash payment recorded",
      paid: true,
      confirmedCount: ordersToPay.length,
      alreadyPaidCount,
      totalOrders: orders.length,
    };
  }

  async handleWebhook(signature: string, payload: Buffer) {
    // First, we need to parse the event to get the restaurant ID from metadata
    // We'll do this without verification first to get the restaurant ID
    let unverifiedEvent: any;
    try {
      unverifiedEvent = JSON.parse(payload.toString());
    } catch (err) {
      throw new BadRequestException("Invalid payload");
    }

    // Get restaurant ID from the session metadata
    const restaurantId = unverifiedEvent?.data?.object?.metadata?.restaurantId;

    if (!restaurantId) {
      throw new BadRequestException("No restaurant ID in webhook metadata");
    }

    // Get restaurant's Stripe secret key
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: { stripeSecretKey: true },
    });

    if (!restaurant?.stripeSecretKey) {
      throw new BadRequestException(
        "Restaurant Stripe configuration not found",
      );
    }

    const stripeSecretKey = decrypt(restaurant.stripeSecretKey);
    const stripe = this.getStripeInstance(stripeSecretKey);

    let event: Stripe.Event;

    try {
      // Now verify the webhook with the correct secret
      event = stripe.webhooks.constructEvent(
        payload,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET || "",
      );
    } catch (err) {
      throw new BadRequestException(`Webhook Error: ${err.message}`);
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;

      // Check if this is a bulk payment
      if (session.metadata?.bulkPayment === "true") {
        await this.handleBulkSuccessfulPayment(session);
      } else {
        await this.handleSuccessfulPayment(session);
      }
    }

    return { received: true };
  }

  private async handleSuccessfulPayment(session: Stripe.Checkout.Session) {
    const orderId = session.metadata?.orderId;

    if (!orderId) {
      console.error("No orderId in session metadata");
      return;
    }

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { table: true },
    });

    if (!order) {
      console.error(`Order ${orderId} not found`);
      return;
    }

    // Mark order as paid and closed
    await this.prisma.order.update({
      where: { id: orderId },
      data: {
        paid: true,
        status: "CLOSED",
        paymentMethod: "STRIPE",
        stripePaymentIntentId: session.payment_intent as string,
      },
    });

    console.log(`Payment successful for order ${orderId}`);
  }

  private async handleBulkSuccessfulPayment(session: Stripe.Checkout.Session) {
    const orderIdsStr = session.metadata?.orderIds;

    if (!orderIdsStr) {
      console.error("No orderIds in session metadata");
      return;
    }

    const orderIds = orderIdsStr.split(",");
    const stripePaymentIntentId = session.payment_intent as string;

    // Mark all orders as paid and closed
    await this.prisma.$transaction(
      orderIds.map((orderId) =>
        this.prisma.order.update({
          where: { id: orderId },
          data: {
            paid: true,
            status: "CLOSED",
            paymentMethod: "STRIPE",
            stripePaymentIntentId,
          },
        }),
      ),
    );

    console.log(`Bulk payment successful for ${orderIds.length} orders`);
  }

  async checkRestaurantStripeConfig(restaurantId: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: {
        stripePublishableKey: true,
        stripeSecretKey: true,
        tipsEnabled: true,
      },
    });

    return {
      hasStripeConfigured:
        !!restaurant?.stripePublishableKey && !!restaurant?.stripeSecretKey,
      publishableKey: restaurant?.stripePublishableKey
        ? decrypt(restaurant.stripePublishableKey)
        : null,
      tipsEnabled: restaurant?.tipsEnabled ?? true,
    };
  }
}
