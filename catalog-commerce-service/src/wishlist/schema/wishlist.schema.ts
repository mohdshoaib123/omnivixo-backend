import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ collection: 'wishlists', timestamps: true })
export class Wishlist {
  // One wishlist per customer
  @Prop({ type: Types.ObjectId, required: true, unique: true })
  customerId: Types.ObjectId;

  // Saved products, oldest first (the newest is added at the end)
  @Prop({ type: [Types.ObjectId], default: [] })
  productIds: Types.ObjectId[];
}

export const WishlistSchema = SchemaFactory.createForClass(Wishlist);