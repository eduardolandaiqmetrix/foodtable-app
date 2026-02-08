import { Controller, Get, Param } from "@nestjs/common";
import { MenuService } from "./menu.service";

@Controller("menu")
export class MenuController {
  constructor(private menuService: MenuService) {}

  @Get(":restaurantId")
  async getMenu(@Param("restaurantId") restaurantId: string) {
    return this.menuService.getMenuByRestaurant(restaurantId);
  }

  @Get(":restaurantId/queue-estimate")
  async getQueueEstimate(@Param("restaurantId") restaurantId: string) {
    return this.menuService.getQueueEstimate(restaurantId);
  }

  @Get("qr/:restaurantId/:qrToken")
  async validateQr(
    @Param("restaurantId") restaurantId: string,
    @Param("qrToken") qrToken: string,
  ) {
    return this.menuService.validateQrToken(restaurantId, qrToken);
  }

  @Get(":restaurantId/theme")
  async getRestaurantTheme(@Param("restaurantId") restaurantId: string) {
    return this.menuService.getRestaurantTheme(restaurantId);
  }

  @Get("item/:id")
  async getMenuItem(@Param("id") id: string) {
    return this.menuService.getMenuItem(id);
  }

  @Get(":restaurantId/sub-items")
  async getSubMenuItems(@Param("restaurantId") restaurantId: string) {
    return this.menuService.getAllSubMenuItems(restaurantId);
  }

  @Get(":restaurantId/active-fees")
  async getActiveFees(@Param("restaurantId") restaurantId: string) {
    return this.menuService.getActiveFees(restaurantId);
  }
}
