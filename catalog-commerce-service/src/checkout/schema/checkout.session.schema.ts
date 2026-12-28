import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export const CHECKOUT_STATUSES = ['open', 'consumed', 'cancelled', 'expired'] as const;
export type CheckoutStatus = (typeof CHECKOUT_STATUSES)[number];

/* ------------------------------------------------------------------ */
/* Everything here is a COPY taken when the quote is made. The Order   */
/* service reads this copy, so the customer pays exactly what he saw.  */
/* All amounts are minor units (paise).                                */
/* ------------------------------------------------------------------ */

@Schema({ _id: false })
export class SessionItem {
  @Prop({ type: Types.ObjectId, required: true }) productId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true }) variantId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true }) vendorId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, required: true }) categoryId: Types.ObjectId;

  @Prop({ required: true }) name: string;
  @Prop({ required: true }) sku: string;
  @Prop() imageUrl?: string;

  // normal price of one unit, and the price after a deal (the same if no deal)
  @Prop({ required: true, min: 0 }) listUnitPrice: number;
  @Prop({ required: true, min: 0 }) unitPrice: number;
  @Prop({ type: Types.ObjectId }) dealId?: Types.ObjectId;

  @Prop({ required: true, min: 1 }) quantity: number;

  // unitPrice x quantity
  @Prop({ required: true, min: 0 }) lineTotal: number;

  // tax inside the price (not added again) and tax added on top
  @Prop({ default: 0, min: 0 }) taxIncluded: number;
  @Prop({ default: 0, min: 0 }) taxAdded: number;
}
export const SessionItemSchema = SchemaFactory.createForClass(SessionItem);

@Schema({ _id: false })
export class SessionAddress {
  @Prop({ required: true }) recipient: string;
  @Prop({ required: true }) phone: string;
  @Prop({ required: true }) line1: string;
  @Prop() line2?: string;
  @Prop({ required: true }) city: string;
  @Prop({ required: true }) region: string;
  @Prop({ required: true }) postalCode: string;
  @Prop({ default: 'IN' }) country: string;
}
export const SessionAddressSchema = SchemaFactory.createForClass(SessionAddress);

@Schema({ _id: false })
export class SessionPricing {
  // goods after deals
  @Prop({ required: true, min: 0 }) subtotal: number;
  // always 0 for now (deals are already inside the prices). The field stays so
  // the quote format that the Order service reads does not change.
  @Prop({ required: true, min: 0 }) discount: number;
  // tax = taxIncluded + taxAdded
  @Prop({ required: true, min: 0 }) tax: number;
  @Prop({ required: true, min: 0 }) taxIncluded: number;
  @Prop({ required: true, min: 0 }) taxAdded: number;
  @Prop({ required: true, min: 0 }) delivery: number;
  // what the customer pays
  @Prop({ required: true, min: 0 }) total: number;
  // how much the deals saved (information for the UI)
  @Prop({ default: 0, min: 0 }) dealSavings: number;
}
export const SessionPricingSchema = SchemaFactory.createForClass(SessionPricing);

/* ------------------------------------------------------------------ */
/* Checkout session = one "quote" with held stock                      */
/* ------------------------------------------------------------------ */
@Schema({ collection: 'checkout_sessions', timestamps: true })
export class CheckoutSession {
  @Prop({ type: Types.ObjectId, required: true })
  customerId: Types.ObjectId;

  // same key = same quote (retry / double click)
  @Prop({ required: true })
  idempotencyKey: string;

  // same key dusre address ke saath aaye to pakadne ke liye
  @Prop({ type: Types.ObjectId, required: true })
  addressId: Types.ObjectId;

  @Prop({ type: String, enum: CHECKOUT_STATUSES, default: 'open' })
  status: CheckoutStatus;

  @Prop({ required: true })
  expiresAt: Date;

  @Prop({ type: [SessionItemSchema], required: true })
  items: SessionItem[];

  @Prop({ type: SessionAddressSchema, required: true })
  addressSnapshot: SessionAddress;

  @Prop({ type: SessionPricingSchema, required: true })
  priceBreakdown: SessionPricing;

  @Prop({ default: 'INR' })
  currency: string;

  @Prop({ type: Types.ObjectId })
  orderId?: Types.ObjectId;

  @Prop()
  consumedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

export const CheckoutSessionSchema = SchemaFactory.createForClass(CheckoutSession);

