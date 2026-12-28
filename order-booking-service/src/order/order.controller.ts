import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

/* ------------------------------------------------------------------ */
/* Customer routes: login + role "customer" required                   */
/* ------------------------------------------------------------------ */
@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('customer')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  // POST /orders
  // Header:  Idempotency-Key: <random id made by the frontend, one per "Place order" click>
  // Body:    { "checkoutSessionId": "...", "paymentMethod": "cod" }
  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() dto: CreateOrderDto,
  ) {
    if (!idempotencyKey || !/^[A-Za-z0-9_-]{8,100}$/.test(idempotencyKey)) {
      throw new BadRequestException(
        'Idempotency-Key header is required (8 to 100 letters, numbers, - or _)',
      );
    }
    const customerId = request.user.sub;
    return this.orders.create(customerId, idempotencyKey, dto);
  }

  // GET /orders?tab=in-progress&page=1&limit=10
  @Get()
  list(@Req() request: AuthenticatedRequest, @Query() query: ListOrdersDto) {
    const customerId = request.user.sub;
    return this.orders.list(customerId, query);
  }

  // GET /orders/:id
  @Get(':id')
  getOne(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    const customerId = request.user.sub;
    return this.orders.getOwn(customerId, id);
  }
}

/* ------------------------------------------------------------------ */
/* Public route: no login. The secret token in the link is the key.    */
/* Put a strict rate limit on it in the API Gateway.                   */
/* ------------------------------------------------------------------ */
@Controller('orders/track')
export class OrderTrackingController {
  constructor(private readonly orders: OrdersService) {}

  // GET /orders/track/:trackingToken
  @Get(':trackingToken')
  track(@Param('trackingToken') trackingToken: string) {
    return this.orders.track(trackingToken);
  }
}