import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { MenuModule } from "./menu/menu.module";
import { OrderModule } from "./order/order.module";
import { KitchenModule } from "./kitchen/kitchen.module";
import { AdminModule } from "./admin/admin.module";
import { PaymentModule } from "./payment/payment.module";
import { SuperAdminModule } from "./super-admin/super-admin.module";
import { UploadModule } from "./upload/upload.module";

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    MenuModule,
    OrderModule,
    KitchenModule,
    AdminModule,
    PaymentModule,
    SuperAdminModule,
    UploadModule,
  ],
})
export class AppModule {}
