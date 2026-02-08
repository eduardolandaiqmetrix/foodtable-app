import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Headers,
  RawBodyRequest,
  Req,
} from "@nestjs/common";
import { PaymentService } from "./payment.service";
import { Request } from "express";

@Controller("payment")
export class PaymentController {
  constructor(private paymentService: PaymentService) {}

  @Get("restaurant/:restaurantId/config")
  async checkRestaurantConfig(@Param("restaurantId") restaurantId: string) {
    return this.paymentService.checkRestaurantStripeConfig(restaurantId);
  }

  @Post("checkout/bulk")
  async createBulkCheckout(
    @Body() body: { orderIds: string[]; tipAmount?: number },
  ) {
    return this.paymentService.createBulkCheckoutSession(
      body.orderIds,
      body.tipAmount,
    );
  }

  @Post("checkout/:orderId")
  async createCheckout(
    @Param("orderId") orderId: string,
    @Body() body: { tipAmount?: number },
  ) {
    return this.paymentService.createCheckoutSession(orderId, body.tipAmount);
  }

  @Post("confirm/:orderId")
  async confirmPayment(@Param("orderId") orderId: string) {
    return this.paymentService.confirmPayment(orderId);
  }

  @Post("confirm-bulk")
  async confirmBulkPayment(@Body() body: { orderIds: string[] }) {
    return this.paymentService.confirmBulkPayment(body.orderIds);
  }

  @Post("mark-cash/:orderId")
  async markCashPayment(@Param("orderId") orderId: string) {
    return this.paymentService.markCashPayment(orderId);
  }

  @Post("mark-cash-bulk")
  async markCashBulkPayment(@Body() body: { orderIds: string[] }) {
    return this.paymentService.markCashBulkPayment(body.orderIds);
  }

  @Post("webhook")
  async handleWebhook(
    @Headers("stripe-signature") signature: string,
    @Req() req: RawBodyRequest<Request>,
  ) {
    return this.paymentService.handleWebhook(signature, req.rawBody);
  }
}
