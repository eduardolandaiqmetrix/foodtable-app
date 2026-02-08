import { Module } from "@nestjs/common";
import { OrderController } from "./order.controller";
import { OrderService } from "./order.service";
import { OrderGateway } from "./order.gateway";
import { NotificationService } from "./notification.service";

@Module({
  controllers: [OrderController],
  providers: [OrderService, OrderGateway, NotificationService],
  exports: [OrderService, OrderGateway, NotificationService],
})
export class OrderModule {}
