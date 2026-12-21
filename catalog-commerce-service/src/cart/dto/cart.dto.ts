import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

/* One line of the cart: which variant and how many.
   We store ONLY ids and quantity. Price and stock are read fresh from the
   catalogue every time, so an old price can never reach the customer. */
@Schema({ _id: false })
export class CartItem {
  @Prop({ type: Types.ObjectId, required: true })
  variantId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  quantity: number;
}
export const CartItemSchema = SchemaFactory.createForClass(CartItem);

@Schema({ collection: 'carts', timestamps: true })
export class Cart {
  // One cart per customer
  @Prop({ type: Types.ObjectId, required: true, unique: true })
  customerId: Types.ObjectId;

  @Prop({ type: [CartItemSchema], default: [] })
  items: CartItem[];
}

export const CartSchema = SchemaFactory.createForClass(Cart);