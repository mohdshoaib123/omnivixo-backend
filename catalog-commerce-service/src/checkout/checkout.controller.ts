import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import  type{ AuthenticatedRequest } from '../common/types/auth.type.js';
import { IdempotencyKey } from '../common/decorators/idempotency-key.decorator.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CheckoutService } from './checkout.service.js';
import { ConsumeSessionDto, CreateCheckoutDto, InternalQuoteQueryDto } from './dto/checkout.dto.js';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import { InternalTokenGuard } from '../common/guards/internal-token.guard.js';

/* ------------------------------------------------------------------ */
/* Customer routes: login + role "customer" required                   */
/* ------------------------------------------------------------------ */
@Controller('checkout')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('customer')
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

 @Post()
create(@Req() request: AuthenticatedRequest,
  @IdempotencyKey() key: string,
  @Body() dto: CreateCheckoutDto,
) {
  return this.checkoutService.create(request.user.sub, key, dto);
}

  // GET /checkout/:id
  @Get(':id')
  getOne(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.checkoutService.getOwn(request.user.sub, id);
  }

  // DELETE /checkout/:id   (cancel the quote and give the stock back)
  @Delete(':id')
  @HttpCode(204)
  cancel(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.checkoutService.cancel(request.user.sub, id);
  }
}

/* ------------------------------------------------------------------ */
/* Internal routes: ONLY for our own services (the Order service).     */
/* Do NOT expose "/internal/*" in the API Gateway.                     */
/* ------------------------------------------------------------------ */
@Controller('internal/checkout-sessions')
@UseGuards(InternalTokenGuard)
export class InternalCheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  // GET /internal/checkout-sessions/:id?customerId=...
  @Get(':id')
  getQuote(
    @Param('id', ParseObjectIdPipe) id: string,
    @Query() query: InternalQuoteQueryDto,
  ) {
    return this.checkoutService.getForOrder(id, query.customerId);
  }

  // POST /internal/checkout-sessions/:id/consume   body: { "orderId": "..." }
  @Post(':id/consume')
  @HttpCode(200)
  consume(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: ConsumeSessionDto,
  ) {
    return this.checkoutService.consume(id, dto.orderId);
  }
}