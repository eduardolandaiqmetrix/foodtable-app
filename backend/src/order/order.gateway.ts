import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { NotificationService } from "./notification.service";
import { Permission } from "../auth/permissions";

@WebSocketGateway({
  namespace: "/kitchen",
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  },
})
export class OrderGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private notificationService: NotificationService) {}

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage("join")
  handleJoinRoom(client: Socket, room: string) {
    console.log(`Client ${client.id} joining room: ${room}`);
    client.join(room);
    return { event: "joined", data: room };
  }

  @SubscribeMessage("joinUser")
  handleJoinUserRoom(client: Socket, userId: string) {
    const room = `user:${userId}`;
    console.log(`Client ${client.id} joining user room: ${room}`);
    client.join(room);
    return { event: "joined", data: room };
  }

  async emitOrderCreated(order: any) {
    // Send to users with RECEIVE_ORDER_CREATED_NOTIFICATIONS permission
    const rooms = await this.notificationService.getPermissionBasedRooms(
      order.restaurantId,
      Permission.RECEIVE_ORDER_CREATED_NOTIFICATIONS,
    );

    rooms.forEach((room) => {
      this.server.to(room).emit("order.created", order);
    });
  }

  async emitOrderUpdated(order: any) {
    // Send to users with any order notification permission
    // This is a general update that multiple permission holders may want to see
    const permissions = [
      Permission.RECEIVE_ORDER_CREATED_NOTIFICATIONS,
      Permission.RECEIVE_ORDER_READY_NOTIFICATIONS,
      Permission.RECEIVE_ORDER_CANCELLED_NOTIFICATIONS,
      Permission.RECEIVE_ORDER_PAID_NOTIFICATIONS,
    ];

    const roomsSet = new Set<string>();
    for (const permission of permissions) {
      const rooms = await this.notificationService.getPermissionBasedRooms(
        order.restaurantId,
        permission,
      );
      rooms.forEach((room) => roomsSet.add(room));
    }

    roomsSet.forEach((room) => {
      this.server.to(room).emit("order.updated", order);
    });
  }

  async emitOrderCancelled(order: any) {
    // Send to users with RECEIVE_ORDER_CANCELLED_NOTIFICATIONS permission
    const rooms = await this.notificationService.getPermissionBasedRooms(
      order.restaurantId,
      Permission.RECEIVE_ORDER_CANCELLED_NOTIFICATIONS,
    );

    rooms.forEach((room) => {
      this.server.to(room).emit("order.cancelled", order);
    });
  }

  async emitOrderPaid(order: any) {
    // Send to users with RECEIVE_ORDER_PAID_NOTIFICATIONS permission
    const rooms = await this.notificationService.getPermissionBasedRooms(
      order.restaurantId,
      Permission.RECEIVE_ORDER_PAID_NOTIFICATIONS,
    );

    rooms.forEach((room) => {
      this.server.to(room).emit("order.paid", order);
    });
  }

  async emitOrderClosed(order: any) {
    // Send to users with order paid notifications (orders are typically closed after payment)
    const rooms = await this.notificationService.getPermissionBasedRooms(
      order.restaurantId,
      Permission.RECEIVE_ORDER_PAID_NOTIFICATIONS,
    );

    rooms.forEach((room) => {
      this.server.to(room).emit("order.closed", order);
    });
  }

  async emitStaffCalled(
    restaurantId: string,
    data: { tableId: string; tableNumber: number | string; timestamp: Date },
  ) {
    // Send to users with RECEIVE_STAFF_CALL_NOTIFICATIONS permission
    const rooms = await this.notificationService.getPermissionBasedRooms(
      restaurantId,
      Permission.RECEIVE_STAFF_CALL_NOTIFICATIONS,
    );

    rooms.forEach((room) => {
      this.server.to(room).emit("staff.called", data);
    });
  }

  async emitPaymentReceived(
    restaurantId: string,
    data: {
      orderId: string;
      orderIds?: string[];
      tableNumber: number | string;
      amount: number;
      timestamp: Date;
    },
  ) {
    // Send to users with RECEIVE_ORDER_PAID_NOTIFICATIONS permission
    const rooms = await this.notificationService.getPermissionBasedRooms(
      restaurantId,
      Permission.RECEIVE_ORDER_PAID_NOTIFICATIONS,
    );

    console.log(
      "[OrderGateway] emitPaymentReceived - Rooms:",
      rooms,
      "Data:",
      data,
    );

    // Use Set to ensure no duplicate rooms
    const uniqueRooms = [...new Set(rooms)];

    uniqueRooms.forEach((room) => {
      console.log("[OrderGateway] Emitting payment.received to room:", room);
      this.server.to(room).emit("payment.received", data);
    });
  }

  async emitKitchenStatusChange(
    restaurantId: string,
    data: {
      orderId: string;
      status: string;
      tableNumber: number | string;
      timestamp: Date;
    },
  ) {
    // Send to users with RECEIVE_ORDER_READY_NOTIFICATIONS permission
    // This handles READY and PREPARING statuses - primarily for staff
    const rooms = await this.notificationService.getPermissionBasedRooms(
      restaurantId,
      Permission.RECEIVE_ORDER_READY_NOTIFICATIONS,
    );

    rooms.forEach((room) => {
      this.server.to(room).emit("kitchen.status", data);
    });
  }

  joinRestaurantRoom(clientId: string, restaurantId: string) {
    const client = this.server.sockets.sockets.get(clientId);
    if (client) {
      client.join(`restaurant:${restaurantId}`);
    }
  }

  joinUserRoom(clientId: string, userId: string) {
    const client = this.server.sockets.sockets.get(clientId);
    if (client) {
      client.join(`user:${userId}`);
    }
  }
}
