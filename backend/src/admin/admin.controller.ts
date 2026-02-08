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
import { AdminService } from "./admin.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PermissionsGuard } from "../auth/permissions.guard";
import { RequirePermissions } from "../auth/permissions.decorator";
import { Permission } from "../auth/permissions";

@Controller("admin")
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AdminController {
  constructor(private adminService: AdminService) {}

  // Categories
  @Post("categories")
  async createCategory(@Request() req, @Body() body: any) {
    return this.adminService.createCategory(req.user.restaurantId, body);
  }

  @Patch("categories/:id")
  async updateCategory(@Param("id") id: string, @Body() body: any) {
    return this.adminService.updateCategory(id, body);
  }

  @Get("categories")
  async getCategories(@Request() req) {
    return this.adminService.getCategories(req.user.restaurantId);
  }

  // Menu Items
  @Post("menu-items")
  async createMenuItem(@Request() req, @Body() body: any) {
    return this.adminService.createMenuItem(req.user.restaurantId, body);
  }

  @Patch("menu-items/:id")
  async updateMenuItem(@Param("id") id: string, @Body() body: any) {
    return this.adminService.updateMenuItem(id, body);
  }

  @Get("menu-items")
  async getMenuItems(@Request() req) {
    return this.adminService.getMenuItems(req.user.restaurantId);
  }

  // Orders
  @Get("orders/recent")
  async getRecentOrders(@Request() req) {
    return this.adminService.getRecentOrders(req.user.restaurantId);
  }

  // Taxes
  @Post("taxes")
  async createTax(@Request() req, @Body() body: any) {
    return this.adminService.createTax(req.user.restaurantId, body);
  }

  @Patch("taxes/:id")
  async updateTax(@Param("id") id: string, @Body() body: any) {
    return this.adminService.updateTax(id, body);
  }

  @Get("taxes")
  async getTaxes(@Request() req) {
    return this.adminService.getTaxes(req.user.restaurantId);
  }

  // Fees
  @Post("fees")
  async createFee(@Request() req, @Body() body: any) {
    return this.adminService.createFee(req.user.restaurantId, body);
  }

  @Patch("fees/:id")
  async updateFee(@Param("id") id: string, @Body() body: any) {
    return this.adminService.updateFee(id, body);
  }

  @Get("fees")
  async getFees(@Request() req) {
    return this.adminService.getFees(req.user.restaurantId);
  }

  @Delete("fees/:id")
  async deleteFee(@Param("id") id: string) {
    return this.adminService.deleteFee(id);
  }

  // Tables
  @Post("tables")
  async createTable(@Request() req, @Body() body: { tableNumber: string }) {
    return this.adminService.createTable(
      req.user.restaurantId,
      body.tableNumber,
    );
  }

  @Get("tables")
  async getTables(@Request() req) {
    return this.adminService.getTables(req.user.restaurantId);
  }

  @Get("tables/:tableId/qr")
  async generateQr(@Request() req, @Param("tableId") tableId: string) {
    return this.adminService.generateQrCode(req.user.restaurantId, tableId);
  }

  @Get("tables/:tableId/orders")
  async getTableOrders(@Request() req, @Param("tableId") tableId: string) {
    return this.adminService.getTableOrders(req.user.restaurantId, tableId);
  }

  @Patch("tables/:tableId/position")
  async updateTablePosition(
    @Param("tableId") tableId: string,
    @Body() body: { gridX: number | null; gridY: number | null },
  ) {
    return this.adminService.updateTablePosition(
      tableId,
      body.gridX,
      body.gridY,
    );
  }

  @Patch("restaurant/layout")
  async updateRestaurantLayout(
    @Request() req,
    @Body() body: { layoutGridWidth: number; layoutGridHeight: number },
  ) {
    return this.adminService.updateRestaurantLayout(
      req.user.restaurantId,
      body.layoutGridWidth,
      body.layoutGridHeight,
    );
  }

  @Get("restaurant")
  async getRestaurant(@Request() req) {
    return this.adminService.getRestaurant(req.user.restaurantId);
  }

  @Post("layout-cells")
  async upsertLayoutCell(
    @Request() req,
    @Body()
    body: {
      gridX: number;
      gridY: number;
      cellType: string;
      tableId?: string;
      orientation?: string;
    },
  ) {
    return this.adminService.upsertLayoutCell(
      req.user.restaurantId,
      body.gridX,
      body.gridY,
      body.cellType,
      body.tableId,
      body.orientation,
    );
  }

  @Get("layout-cells")
  async getLayoutCells(@Request() req) {
    return this.adminService.getLayoutCells(req.user.restaurantId);
  }

  @Delete("layout-cells/:gridX/:gridY")
  async deleteLayoutCell(
    @Request() req,
    @Param("gridX") gridX: string,
    @Param("gridY") gridY: string,
  ) {
    return this.adminService.deleteLayoutCell(
      req.user.restaurantId,
      parseInt(gridX),
      parseInt(gridY),
    );
  }

  // User Management
  @Get("users")
  @RequirePermissions(Permission.VIEW_USERS)
  async getUsers(@Request() req) {
    return this.adminService.getRestaurantUsers(req.user.restaurantId);
  }

  @Post("users")
  @RequirePermissions(Permission.CREATE_USER)
  async createUser(
    @Request() req,
    @Body()
    body: {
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
    return this.adminService.createRestaurantUser(req.user.restaurantId, body);
  }

  @Patch("users/:id")
  @RequirePermissions(Permission.EDIT_USER)
  async updateUser(
    @Request() req,
    @Param("id") id: string,
    @Body()
    body: {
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
    return this.adminService.updateRestaurantUser(
      req.user.restaurantId,
      id,
      body,
    );
  }

  @Delete("users/:id")
  @RequirePermissions(Permission.DELETE_USER)
  async deleteUser(@Request() req, @Param("id") id: string) {
    return this.adminService.deleteRestaurantUser(req.user.restaurantId, id);
  }

  // Permissions Management
  @Get("users/:id/permissions")
  @RequirePermissions(Permission.MANAGE_PERMISSIONS)
  async getUserPermissions(@Param("id") id: string) {
    return this.adminService.getUserPermissions(id);
  }

  @Post("users/:id/permissions")
  @RequirePermissions(Permission.MANAGE_PERMISSIONS)
  async updateUserPermissions(
    @Param("id") id: string,
    @Body() body: { permissions: Permission[] },
  ) {
    return this.adminService.updateUserPermissions(id, body.permissions);
  }

  @Get("permissions/available")
  @RequirePermissions(Permission.MANAGE_PERMISSIONS)
  async getAvailablePermissions() {
    return Object.values(Permission);
  }

  // Stripe Key Management (Admin only)
  @Get("stripe-key/status")
  async getStripeKeyStatus(@Request() req) {
    return this.adminService.getRestaurantStripeKeyStatus(
      req.user.restaurantId,
    );
  }

  @Patch("stripe-key")
  async updateStripeKey(
    @Request() req,
    @Body() body: { stripePublishableKey: string; stripeSecretKey: string },
  ) {
    return this.adminService.updateRestaurantStripeKeys(
      req.user.restaurantId,
      body.stripePublishableKey,
      body.stripeSecretKey,
    );
  }

  @Delete("stripe-key")
  async removeStripeKey(@Request() req) {
    return this.adminService.removeRestaurantStripeKeys(req.user.restaurantId);
  }

  // Orders
  @Patch("orders/:orderId/mark-paid")
  async markOrderAsPaid(
    @Param("orderId") orderId: string,
    @Body()
    body: {
      paymentMethod: "CASH" | "CARD" | "STRIPE";
      cardIdentifier?: string;
    },
  ) {
    console.log("[AdminController] markOrderAsPaid called:", {
      orderId,
      paymentMethod: body.paymentMethod,
      hasCardIdentifier: !!body.cardIdentifier,
      timestamp: new Date().toISOString(),
    });

    return this.adminService.markOrderAsPaid(
      orderId,
      body.paymentMethod,
      body.cardIdentifier,
    );
  }

  @Patch("orders/:orderId/assign")
  async assignOrder(
    @Param("orderId") orderId: string,
    @Body() body: { userId: string | null },
    @Request() req,
  ) {
    return this.adminService.assignOrder(
      orderId,
      body.userId,
      req.user.restaurantId,
    );
  }

  // Restaurant Theme
  @Get("theme")
  async getRestaurantTheme(@Request() req) {
    return this.adminService.getRestaurantTheme(req.user.restaurantId);
  }

  @Patch("theme")
  async updateRestaurantTheme(
    @Request() req,
    @Body()
    body: {
      primaryColor?: string;
      secondaryColor?: string;
      accentColor?: string;
    },
  ) {
    return this.adminService.updateRestaurantTheme(req.user.restaurantId, body);
  }

  @Patch("settings/warning-thresholds")
  async updateWarningThresholds(
    @Request() req,
    @Body()
    body: {
      warningThreshold1: number;
      warningThreshold2: number;
      warningThreshold3: number;
    },
  ) {
    return this.adminService.updateWarningThresholds(
      req.user.restaurantId,
      body,
    );
  }

  @Patch("settings/default-language")
  async updateDefaultLanguage(
    @Request() req,
    @Body()
    body: {
      defaultLanguage: string;
    },
  ) {
    return this.adminService.updateDefaultLanguage(
      req.user.restaurantId,
      body.defaultLanguage,
    );
  }

  @Patch("settings/tips")
  async updateTipSettings(
    @Request() req,
    @Body()
    body: {
      tipsEnabled: boolean;
    },
  ) {
    return this.adminService.updateTipSettings(
      req.user.restaurantId,
      body.tipsEnabled,
    );
  }

  // Sub-menu Items
  @Get("sub-menu-items")
  async getSubMenuItems(@Request() req) {
    return this.adminService.getSubMenuItems(req.user.restaurantId);
  }

  @Post("sub-menu-items")
  async createSubMenuItem(@Request() req, @Body() body: any) {
    return this.adminService.createSubMenuItem(req.user.restaurantId, body);
  }

  @Patch("sub-menu-items/:id")
  async updateSubMenuItem(@Param("id") id: string, @Body() body: any) {
    return this.adminService.updateSubMenuItem(id, body);
  }

  @Delete("sub-menu-items/:id")
  async deleteSubMenuItem(@Param("id") id: string) {
    return this.adminService.deleteSubMenuItem(id);
  }

  @Post("menu-items/:menuItemId/sub-items/:subMenuItemId")
  async attachSubMenuItem(
    @Param("menuItemId") menuItemId: string,
    @Param("subMenuItemId") subMenuItemId: string,
    @Body() body: { isRequired?: boolean; displayOrder?: number },
  ) {
    return this.adminService.attachSubMenuItemToMenuItem(
      menuItemId,
      subMenuItemId,
      body.isRequired,
      body.displayOrder,
    );
  }

  @Delete("menu-items/:menuItemId/sub-items/:subMenuItemId")
  async detachSubMenuItem(
    @Param("menuItemId") menuItemId: string,
    @Param("subMenuItemId") subMenuItemId: string,
  ) {
    return this.adminService.detachSubMenuItemFromMenuItem(
      menuItemId,
      subMenuItemId,
    );
  }

  @Patch("menu-items/:menuItemId/sub-items")
  async updateMenuItemSubItems(
    @Param("menuItemId") menuItemId: string,
    @Body() body: { subMenuItemIds: string[] },
  ) {
    return this.adminService.updateMenuItemSubMenuItem(
      menuItemId,
      body.subMenuItemIds,
    );
  }

  // Menu Item Types (Tags)
  @Get("menu-item-types")
  async getMenuItemTypes(@Request() req) {
    return this.adminService.getMenuItemTypes(req.user.restaurantId);
  }

  @Post("menu-item-types")
  async createMenuItemType(@Request() req, @Body() body: any) {
    return this.adminService.createMenuItemType(req.user.restaurantId, body);
  }

  @Patch("menu-item-types/:id")
  async updateMenuItemType(@Param("id") id: string, @Body() body: any) {
    return this.adminService.updateMenuItemType(id, body);
  }

  @Delete("menu-item-types/:id")
  async deleteMenuItemType(@Param("id") id: string) {
    return this.adminService.deleteMenuItemType(id);
  }

  @Post("menu-items/:menuItemId/types/:typeId")
  async assignTypeToMenuItem(
    @Param("menuItemId") menuItemId: string,
    @Param("typeId") typeId: string,
  ) {
    return this.adminService.assignTypeToMenuItem(menuItemId, typeId);
  }

  @Delete("menu-items/:menuItemId/types/:typeId")
  async removeTypeFromMenuItem(
    @Param("menuItemId") menuItemId: string,
    @Param("typeId") typeId: string,
  ) {
    return this.adminService.removeTypeFromMenuItem(menuItemId, typeId);
  }

  @Patch("menu-items/:menuItemId/types")
  async updateMenuItemTypes(
    @Param("menuItemId") menuItemId: string,
    @Body() body: { typeIds: string[] },
  ) {
    return this.adminService.updateMenuItemTypes(menuItemId, body.typeIds);
  }

  // Analytics & Reports
  @Get("analytics/overview")
  async getAnalyticsOverview(
    @Request() req,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
  ) {
    return this.adminService.getAnalyticsOverview(
      req.user.restaurantId,
      startDate,
      endDate,
    );
  }

  @Get("analytics/sales")
  async getSalesAnalytics(
    @Request() req,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
    @Query("groupBy") groupBy?: "day" | "week" | "month",
  ) {
    return this.adminService.getSalesAnalytics(
      req.user.restaurantId,
      startDate,
      endDate,
      groupBy || "day",
    );
  }

  @Get("analytics/payment-methods")
  async getPaymentMethodsAnalytics(
    @Request() req,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
  ) {
    return this.adminService.getPaymentMethodsAnalytics(
      req.user.restaurantId,
      startDate,
      endDate,
    );
  }

  @Get("analytics/order-status")
  async getOrderStatusAnalytics(
    @Request() req,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
  ) {
    return this.adminService.getOrderStatusAnalytics(
      req.user.restaurantId,
      startDate,
      endDate,
    );
  }

  @Get("analytics/top-items")
  async getTopItems(
    @Request() req,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
    @Query("limit") limit?: string,
  ) {
    return this.adminService.getTopItems(
      req.user.restaurantId,
      startDate,
      endDate,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Get("analytics/inventory")
  async getInventoryAnalytics(@Request() req) {
    return this.adminService.getInventoryAnalytics(req.user.restaurantId);
  }

  @Get("analytics/export-sales")
  async exportSales(
    @Request() req,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
  ) {
    return this.adminService.exportSalesCSV(
      req.user.restaurantId,
      startDate,
      endDate,
    );
  }

  // Theme Settings
  @Patch("restaurant/theme")
  @RequirePermissions(Permission.EDIT_THEME)
  async updateTheme(
    @Request() req,
    @Body()
    body: {
      primaryColor?: string;
      secondaryColor?: string;
      accentColor?: string;
    },
  ) {
    return this.adminService.updateRestaurantTheme(req.user.restaurantId, body);
  }

  @Get("restaurant/theme")
  async getTheme(@Request() req) {
    return this.adminService.getRestaurantTheme(req.user.restaurantId);
  }
}
