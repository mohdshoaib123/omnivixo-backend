import { IsMongoId } from 'class-validator';

export class CreateCheckoutDto {
  // One of the customer's saved addresses
  @IsMongoId()
  addressId: string;
}

/* ---- for the Order service (internal routes) ---- */

export class InternalQuoteQueryDto {
  @IsMongoId()
  customerId: string;
}

export class ConsumeSessionDto {
  @IsMongoId()
  orderId: string;
}