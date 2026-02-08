import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  ForbiddenException,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { SuperAdminService } from "./super-admin.service";
import { Permission } from "../auth/permissions";

@Controller("super-admin")
@UseGuards(JwtAuthGuard)
export class SuperAdminController {
  constructor(private superAdminService: SuperAdminService) {}

  private checkSuperAdmin(req: any) {
    if (req.user.role !== "SUPER_ADMIN") {
      throw new ForbiddenException("Super admin access required");
    }
  }

  // Restaurant Management
  @Post("restaurants")
  async createRestaurant(
    @Request() req,
    @Body() body: { name: string; slug: string },
  ) {
    this.checkSuperAdmin(req);
    return this.superAdminService.createRestaurant(body);
  }

  @Get("restaurants")
  async getAllRestaurants(@Request() req) {
    this.checkSuperAdmin(req);
    return this.superAdminService.getAllRestaurants();
  }

  @Get("restaurants/:id")
  async getRestaurant(@Request() req, @Param("id") id: string) {
    this.checkSuperAdmin(req);
    return this.superAdminService.getRestaurant(id);
  }

  @Patch("restaurants/:id")
  async updateRestaurant(
    @Request() req,
    @Param("id") id: string,
    @Body() body: { name?: string; slug?: string },
  ) {
    this.checkSuperAdmin(req);
    return this.superAdminService.updateRestaurant(id, body);
  }

  @Delete("restaurants/:id")
  async deleteRestaurant(@Request() req, @Param("id") id: string) {
    this.checkSuperAdmin(req);
    return this.superAdminService.deleteRestaurant(id);
  }

  // User Management
  @Post("users")
  async createUser(
    @Request() req,
    @Body()
    body: {
      email: string;
      password: string;
      name: string;
      role: "USER" | "SUPER_ADMIN";
      restaurantId: string;
    },
  ) {
    this.checkSuperAdmin(req);
    return this.superAdminService.createUser(body);
  }

  @Get("users")
  async getAllUsers(@Request() req) {
    this.checkSuperAdmin(req);
    return this.superAdminService.getAllUsers();
  }

  @Patch("users/:id")
  async updateUser(
    @Request() req,
    @Param("id") id: string,
    @Body()
    body: {
      name?: string;
      email?: string;
      role?: "USER" | "SUPER_ADMIN";
      isActive?: boolean;
      password?: string;
    },
  ) {
    this.checkSuperAdmin(req);
    return this.superAdminService.updateUser(id, body);
  }

  @Delete("users/:id")
  async deleteUser(@Request() req, @Param("id") id: string) {
    this.checkSuperAdmin(req);
    return this.superAdminService.deleteUser(id);
  }

  // Permission Management
  @Get("users/:id/permissions")
  async getUserPermissions(@Request() req, @Param("id") id: string) {
    this.checkSuperAdmin(req);
    return this.superAdminService.getUserPermissions(id);
  }

  @Post("users/:id/permissions")
  async updateUserPermissions(
    @Request() req,
    @Param("id") id: string,
    @Body() body: { permissions: Permission[] },
  ) {
    this.checkSuperAdmin(req);
    return this.superAdminService.updateUserPermissions(id, body.permissions);
  }

  // Stripe Key Management
  @Patch("restaurants/:id/stripe-key")
  async updateStripeKey(
    @Request() req,
    @Param("id") id: string,
    @Body() body: { stripePublishableKey: string; stripeSecretKey: string },
  ) {
    this.checkSuperAdmin(req);
    return this.superAdminService.updateStripeKey(
      id,
      body.stripePublishableKey,
      body.stripeSecretKey,
    );
  }

  @Delete("restaurants/:id/stripe-key")
  async removeStripeKey(@Request() req, @Param("id") id: string) {
    this.checkSuperAdmin(req);
    return this.superAdminService.removeStripeKey(id);
  }

  @Patch("restaurants/:id/settings/tips")
  async updateRestaurantTipSettings(
    @Request() req,
    @Param("id") id: string,
    @Body() body: { tipsEnabled: boolean },
  ) {
    this.checkSuperAdmin(req);
    return this.superAdminService.updateTipSettings(id, body.tipsEnabled);
  }

  // Fee Management
  @Post("restaurants/:id/fees")
  async createFee(
    @Request() req,
    @Param("id") restaurantId: string,
    @Body() body: any,
  ) {
    this.checkSuperAdmin(req);
    return this.superAdminService.createFee(restaurantId, body);
  }

  @Patch("fees/:id")
  async updateFee(@Request() req, @Param("id") id: string, @Body() body: any) {
    this.checkSuperAdmin(req);
    return this.superAdminService.updateFee(id, body);
  }

  @Get("restaurants/:id/fees")
  async getFees(@Request() req, @Param("id") restaurantId: string) {
    this.checkSuperAdmin(req);
    return this.superAdminService.getFees(restaurantId);
  }

  @Delete("fees/:id")
  async deleteFee(@Request() req, @Param("id") id: string) {
    this.checkSuperAdmin(req);
    return this.superAdminService.deleteFee(id);
  }

  // Tax Management
  @Get("restaurants/:id/taxes")
  async getTaxes(@Request() req, @Param("id") restaurantId: string) {
    this.checkSuperAdmin(req);
    return this.superAdminService.getTaxes(restaurantId);
  }
}
