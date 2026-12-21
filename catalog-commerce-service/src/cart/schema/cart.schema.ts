import { Type } from 'class-transformer';
import { IsInt, IsMongoId, Max, Min } from 'class-validator';

// Most units of ONE item in a cart, and most different items in a cart
export const MAX_QUANTITY_PER_ITEM = 10;
export const MAX_CART_LINES = 50;

export class AddToCartDto {
  @IsMongoId()
  variantId: string;

  // How many to ADD (added to what is already in the cart)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_QUANTITY_PER_ITEM)
  quantity: number = 1;
}

export class UpdateCartItemDto {
  // The NEW quantity (not "add"). To remove an item use DELETE.
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_QUANTITY_PER_ITEM)
  quantity: number;
}