import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { PointSchema } from '../../shop/schema/shop.schema.js';
import {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from '../order-rules.js';
import type {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '../order-rules.js';

/* ------------------------------------------------------------------ */
/* Everything below is a COPY (snapshot) taken at the moment of        */
/* ordering. Later changes to the product, price or address never      */
/* change an old order or its receipt.                                 */
/* ------------------------------------------------------------------ */

@Schema({ _id: false })
export class OrderItem {
  @Prop({ type: Types.ObjectId, required: true })
  productId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  variantId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  vendorId: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  sku: string;

  @Prop()
  media?: string;

  // minor units (paise): INR 1,599.00 is 159900
  @Prop({ required: true, min: 0 })
  unitPrice: number;

  @Prop({ required: true, min: 1 })
  quantity: number;

  @Prop({ required: true, min: 0 })
  lineTotal: number;
}
export const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

/* Copy of the customer's saved Address */
@Schema({ _id: false })
export class ShippingAddress {
  @Prop({ default: 'Home', trim: true })
  label: string;

  @Prop({ required: true, trim: true })
  recipient: string;

  @Prop({ required: true })
  phone: string;

  @Prop({ required: true, trim: true })
  line1: string;

  @Prop({ trim: true })
  line2?: string;

  @Prop({ required: true, trim: true })
  city: string;

  @Prop({ required: true, trim: true })
  region: string; // state

  @Prop({ required: true })
  postalCode: string;

  @Prop({ default: 'IN' })
  country: string;

  // GeoJSON [longitude, latitude]
  @Prop({ type: PointSchema })
  location?: { type: 'Point'; coordinates: [number, number] };
}
export const ShippingAddressSchema =
  SchemaFactory.createForClass(ShippingAddress);

// All amounts are in minor units (paise)
@Schema({ _id: false })
export class PriceBreakdown {
  @Prop({ required: true, min: 0 }) subtotal: number;
  @Prop({ required: true, min: 0 }) discount: number;
  @Prop({ required: true, min: 0 }) tax: number;
  @Prop({ required: true, min: 0 }) delivery: number;
  @Prop({ required: true, min: 0 }) total: number;
}
export const PriceBreakdownSchema =
  SchemaFactory.createForClass(PriceBreakdown);

/* One line of history. Never edited, only added. */
@Schema({ _id: false })
export class StatusEntry {
  @Prop({ required: true })
  status: string;

  @Prop({ required: true })
  at: Date;

  // Who did it. Empty when the system did it.
  @Prop({ type: Types.ObjectId })
  actorId?: Types.ObjectId;

  @Prop()
  note?: string;
}
export const StatusEntrySchema = SchemaFactory.createForClass(StatusEntry);

/* ------------------------------------------------------------------ */
/* Order                                                               */
/* ------------------------------------------------------------------ */
@Schema({ collection: 'orders', timestamps: true })
export class Order {
  // Shown to the customer, e.g. "OMV-20261222-9F3A1C2B"
  @Prop({ required: true, unique: true })
  orderNumber: string;

  @Prop({ type: Types.ObjectId, required: true })
  customerId: Types.ObjectId;

  // UNIQUE: one quote can become only one order.
  @Prop({ type: Types.ObjectId, required: true, unique: true })
  checkoutSessionId: Types.ObjectId;

  // The Idempotency-Key header. Same key again = same order.
  @Prop({ required: true })
  idempotencyKey: string;

  @Prop({ type: [OrderItemSchema], required: true })
  items: OrderItem[];

  @Prop({ type: ShippingAddressSchema, required: true })
  addressSnapshot: ShippingAddress;

  @Prop({ type: PriceBreakdownSchema, required: true })
  priceBreakdown: PriceBreakdown;

  @Prop({ default: 'INR' })
  currency: string;

  /* ---- payment (the Payment service owns the real payment) ---- */
  @Prop({ type: String, enum: PAYMENT_METHODS, required: true })
  paymentMethod: PaymentMethod;

  @Prop({ type: String, enum: PAYMENT_STATUSES, default: 'pending' })
  paymentStatus: PaymentStatus;

  @Prop({ type: Types.ObjectId })
  paymentId?: Types.ObjectId;

  /* ---- progress ---- */
  @Prop({ type: String, enum: ORDER_STATUSES, default: 'placed' })
  status: OrderStatus;

  @Prop({ type: [StatusEntrySchema], default: [] })
  statusHistory: StatusEntry[];

  @Prop()
  estimatedDeliveryFrom?: Date;

  @Prop()
  estimatedDeliveryTo?: Date;

  @Prop()
  deliveredAt?: Date;

  @Prop()
  cancelledAt?: Date;

  @Prop()
  cancellationReason?: string;

  // Secret code for "track without login". Random.
  @Prop({ required: true, unique: true })
  trackingToken: string;

  createdAt: Date;
  updatedAt: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);

// "My orders", newest first
OrderSchema.index({ customerId: 1, createdAt: -1 });

// Same customer can not reuse an Idempotency-Key
OrderSchema.index({ customerId: 1, idempotencyKey: 1 }, { unique: true });

// Tabs: in-progress / delivered / cancelled
OrderSchema.index({ customerId: 1, status: 1, createdAt: -1 });