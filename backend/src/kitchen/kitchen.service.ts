import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class KitchenService {
  constructor(private prisma: PrismaService) {}

  async getActiveOrders(restaurantId: string) {
    return this.prisma.order.findMany({
      where: {
        restaurantId,
        paid: false,
        status: {
          in: ["PENDING", "PREPARING", "READY"],
        },
      },
      include: {
        assignedToUser: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        table: true,
        orderItems: {
          include: {
            menuItem: true,
            taxes: true,
            subMenuItems: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });
  }
}
