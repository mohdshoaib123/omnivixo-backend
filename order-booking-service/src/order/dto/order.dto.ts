import { Type } from 'class-transformer';
import { IsIn, IsInt, IsMongoId, IsOptional, Max, Min } from 'class-validator';
import { PAYMENT_METHODS, PaymentMethod } from './order-rules';

export class CreateOrderDto {
  // The quote returned by POST /checkout
  @IsMongoId()
  checkoutSessionId: string;

  @IsIn(PAYMENT_METHODS)
  paymentMethod: PaymentMethod;
}

export class ListOrdersDto {
  // The tabs of the "My Orders" page
  @IsOptional()
  @IsIn(['all', 'in-progress', 'delivered', 'cancelled'])
  tab: 'all' | 'in-progress' | 'delivered' | 'cancelled' = 'all';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 10;
}