import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from "@nestjs/common";
import { OrderService } from "./order.service";
import { OrderGateway } from "./order.gateway";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PermissionsGuard } from "../auth/permissions.guard";
import { RequirePermissions } from "../auth/permissions.decorator";
import { Permission } from "../auth/permissions";

@Controller("order")
export class OrderController {
  constructor(
    private orderService: OrderService,
    private orderGateway: OrderGateway,
  ) {}

  @Get("table/:tableId")
  async getOrCreateOrder(@Param("tableId") tableId: string) {
    return this.orderService.getOrCreateOrderForTable(tableId);
  }

  @Get("table/:tableId/all")
  async getAllTableOrders(@Param("tableId") tableId: string) {
    return this.orderService.getTableOrders(tableId);
  }

  @Post("table/:tableId/new")
  async createNewOrder(
    @Param("tableId") tableId: string,
    @Body() body?: { customerName?: string; userId?: string },
  ) {
    return this.orderService.createNewOrderForTable(
      tableId,
      body?.customerName,
      body?.userId,
    );
  }

  @Post("table/:tableId/call-staff")
  async callStaff(@Param("tableId") tableId: string) {
    const table = await this.orderService.getTableInfo(tableId);

    // Emit real-time event to kitchen and admin
    this.orderGateway.emitStaffCalled(table.restaurantId, {
      tableId: table.id,
      tableNumber: table.tableNumber,
      timestamp: new Date(),
    });

    return { success: true, message: "Staff has been notified" };
  }

  @Get("previous")
  @UseGuards(JwtAuthGuard)
  async getPreviousOrders(
    @Request() req,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
    @Query("tableNumber") tableNumber?: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 20;

    return this.orderService.getPreviousOrders(
      req.user.restaurantId,
      pageNum,
      limitNum,
      tableNumber,
      startDate,
      endDate,
    );
  }

  @Post(":orderId/items")
  async addItem(
    @Param("orderId") orderId: string,
    @Body()
    body: {
      menuItemId: string;
      quantity: number;
      notes?: string;
      allergies?: string;
      subMenuItems?: Array<{ subMenuItemId: string; quantity: number }>;
    },
  ) {
    const result = await this.orderService.addItemToOrder(
      orderId,
      body.menuItemId,
      body.quantity,
      body.notes,
      body.allergies,
      body.subMenuItems,
    );

    // Emit real-time event
    this.orderGateway.emitOrderUpdated(result.order);

    return result;
  }

  @Get(":orderId")
  async getOrder(@Param("orderId") orderId: string) {
    return this.orderService.getOrder(orderId);
  }

  @Get(":orderId/estimate")
  async getEstimate(@Param("orderId") orderId: string) {
    const order = await this.orderService.getOrder(orderId);
    return this.orderService.getEstimatedWaitTime(
      order.table.restaurantId,
      orderId,
    );
  }

  @Patch(":orderId/status")
  async updateStatus(
    @Param("orderId") orderId: string,
    @Body() body: { status: string },
  ) {
    const order = await this.orderService.updateOrderStatus(
      orderId,
      body.status,
    );

    // Don't send general order.updated notifications for PREPARING or READY status
    // READY status has its own kitchen.status notification (orange)
    // PREPARING status doesn't need any notification
    if (body.status !== "PREPARING" && body.status !== "READY") {
      this.orderGateway.emitOrderUpdated(order);
    }

    // Emit kitchen notification only for READY status (when order is ready to serve)
    if (body.status === "READY") {
      this.orderGateway.emitKitchenStatusChange(order.restaurantId, {
        orderId: order.id,
        status: body.status,
        tableNumber: order.table.tableNumber,
        timestamp: new Date(),
      });
    }

    return order;
  }

  @Post("bulk-payment")
  async prepareBulkPayment(@Body() body: { orderIds: string[] }) {
    return this.orderService.payMultipleOrders(body.orderIds);
  }

  @Post("bulk-payment/confirm")
  async confirmBulkPayment(
    @Body() body: { orderIds: string[]; stripeSessionId?: string },
  ) {
    return this.orderService.markOrdersAsPaid(
      body.orderIds,
      body.stripeSessionId,
    );
  }

  @Delete("items/:orderItemId")
  async removeOrderItem(
    @Param("orderItemId") orderItemId: string,
    @Body() body?: { quantity?: number },
  ) {
    const order = await this.orderService.removeOrderItem(
      orderItemId,
      body?.quantity,
    );

    // Emit real-time event
    this.orderGateway.emitOrderUpdated(order);

    return order;
  }

  @Patch(":orderId/cancel")
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(Permission.CANCEL_ORDER)
  async cancelOrder(@Param("orderId") orderId: string) {
    const order = await this.orderService.cancelOrder(orderId);

    // Emit cancelled notification
    this.orderGateway.emitOrderCancelled(order);

    return { success: true, message: "Order cancelled successfully", order };
  }
}
