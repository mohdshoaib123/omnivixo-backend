import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { StatusEntry, StatusEntrySchema } from '../../orders/schemas/order.schema';

export const RETURN_TYPES = ['return', 'exchange', 'replacement'] as const;
export type ReturnType = (typeof RETURN_TYPES)[number];

// requested -> approved -> pickup_scheduled -> picked_up -> inspecting
//           -> refunded | exchanged | replaced        (the three last ones are final)
// rejected and cancelled are also final.
export const RETURN_STATUSES = [
  'requested',
  'approved',
  'rejected',
  'pickup_scheduled',
  'picked_up',
  'inspecting',
  'refunded',
  'exchanged',
  'replaced',
  'cancelled',
] as const;
export type ReturnStatus = (typeof RETURN_STATUSES)[number];

// A request that was rejected or cancelled does NOT block a new request
export const INACTIVE_RETURN_STATUSES: ReturnStatus[] = ['rejected', 'cancelled'];

/* The items of the request: a COPY of the order line (so it never changes) */
@Schema({ _id: false })
export class ReturnItem {
  @Prop({ type: Types.ObjectId, required: true })
  variantId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  productId: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  sku: string;

  @Prop()
  imageUrl?: string;

  // price paid for ONE unit, minor units (paise)
  @Prop({ required: true, min: 0 })
  unitPrice: number;

  // how many units come back
  @Prop({ required: true, min: 1 })
  quantity: number;
}
export const ReturnItemSchema = SchemaFactory.createForClass(ReturnItem);

@Schema({ collection: 'return_requests', timestamps: true })
export class ReturnRequest {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  orderId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true, index: true })
  customerId: Types.ObjectId;

  @Prop({ enum: RETURN_TYPES, required: true })
  type: ReturnType;

  @Prop({ type: [ReturnItemSchema], required: true })
  items: ReturnItem[];

  @Prop({ required: true, trim: true })
  reason: string;

  @Prop({ trim: true })
  note?: string;

  @Prop({ enum: RETURN_STATUSES, default: 'requested' })
  status: ReturnStatus;

  @Prop({ type: [StatusEntrySchema], default: [] })
  statusHistory: StatusEntry[];

  createdAt: Date;
  updatedAt: Date;
}

export const ReturnRequestSchema = SchemaFactory.createForClass(ReturnRequest);

