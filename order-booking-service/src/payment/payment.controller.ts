import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { AuthenticatedRequest } from '../common/types/common.types.js';
import { PaymentsService } from './payments.service.js';
import { CreateRefundDto, PaymentCheckoutDto } from './dto/payments.dto.js';

@Controller()
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('payments/checkout')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('customer')
  createPayment(
    @Body() dto: PaymentCheckoutDto,
    @Req() req: AuthenticatedRequest,
    @Headers('idempotency-key') key = '',
  ) {
    return this.payments.createPayment(dto, req.user.sub, key, req.headers.authorization);
  }

  // Public route, signature se verify hota hai
  @Post('payments/webhooks/:provider')
  @HttpCode(200)
  webhook(
    @Param('provider') provider: string,
    @Req() req: RawBodyRequest<Request>,
    @Body() body: Record<string, any>,
  ) {
    // main.ts mein rawBody: true zaroori hai
    if (!req.rawBody) {
      throw new BadRequestException('Raw webhook body is required');
    }
    return this.payments.processWebhook(provider, req.rawBody, req.headers, body);
  }

  @Post('payments/:id/refunds')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('smart-admin', 'super-admin')
  refundPayment(
    @Param('id') paymentId: string,
    @Body() dto: CreateRefundDto,
    @Req() req: AuthenticatedRequest,
    @Headers('idempotency-key') key = '',
  ) {
    const { sub, email } = req.user;
    return this.payments.refundPayment(paymentId, dto, key, { sub, email, ip: req.ip });
  }

  @Get('orders/:id/payment-methods')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('customer')
  getPaymentMethods(@Param('id') orderId: string, @Req() req: AuthenticatedRequest) {
    return this.payments.getPaymentMethods(
      orderId,
      req.user.sub,
      req.headers.authorization,
    );
  }
}