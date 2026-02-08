import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { Permission } from "../auth/permissions";

@Injectable()
export class NotificationService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get all users with a specific permission for a restaurant
   */
  async getUsersWithPermission(
    restaurantId: string,
    permission: Permission,
  ): Promise<string[]> {
    const users = await this.prisma.user.findMany({
      where: {
        restaurantId,
        permissions: {
          some: {
            permission,
          },
        },
      },
      select: {
        id: true,
      },
    });

    return users.map((u) => u.id);
  }

  /**
   * Get socket room names for users with a specific permission
   */
  async getPermissionBasedRooms(
    restaurantId: string,
    permission: Permission,
  ): Promise<string[]> {
    const userIds = await this.getUsersWithPermission(restaurantId, permission);
    return userIds.map((userId) => `user:${userId}`);
  }

  /**
   * Check if a user has a specific permission
   */
  async userHasPermission(
    userId: string,
    permission: Permission,
  ): Promise<boolean> {
    const userPermission = await this.prisma.userPermission.findFirst({
      where: {
        userId,
        permission,
      },
    });

    return !!userPermission;
  }
}
