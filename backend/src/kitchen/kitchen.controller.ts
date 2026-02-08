import { Controller, Get, UseGuards, Request } from "@nestjs/common";
import { KitchenService } from "./kitchen.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("kitchen")
@UseGuards(JwtAuthGuard)
export class KitchenController {
  constructor(private kitchenService: KitchenService) {}

  @Get("orders")
  async getOrders(@Request() req) {
    return this.kitchenService.getActiveOrders(req.user.restaurantId);
  }
}
