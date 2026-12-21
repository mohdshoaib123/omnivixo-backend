import { ArrayMaxSize, IsArray, IsMongoId } from 'class-validator';

export const MAX_WISHLIST_ITEMS = 200;

export class ReplaceWishlistDto {
  // The whole new list. Send [] to clear the wishlist.
  @IsArray()
  @ArrayMaxSize(MAX_WISHLIST_ITEMS)
  @IsMongoId({ each: true })
  productIds: string[];
}
