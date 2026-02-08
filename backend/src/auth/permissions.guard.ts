import { Injectable, CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Permission } from "./permissions";
import { PERMISSIONS_KEY } from "./permissions.decorator";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<Permission[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return false;
    }

    // Super admins have all permissions
    if (user.role === "SUPER_ADMIN") {
      return true;
    }

    // Fetch user permissions from database
    const userPermissions = await this.prisma.userPermission.findMany({
      where: { userId: user.id },
      select: { permission: true },
    });

    const userPermissionSet = new Set(userPermissions.map((p) => p.permission));

    // Check if user has all required permissions
    return requiredPermissions.every((permission) =>
      userPermissionSet.has(permission),
    );
  }
}
