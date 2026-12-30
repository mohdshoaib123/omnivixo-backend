import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import type { Money } from '../../common/types/common.types.js';

export type RefundDocument = HydratedDocument<Refund>;

@Schema({ collection: 'refunds', timestamps: true })
export class Refund {
  @Prop({ required: true, unique: true, index: true })
  refundRef!: string;

  @Prop({ required: true, index: true })
  paymentId!: string;

  @Prop({ required: true, index: true })
  orderId!: string;

  @Prop({ type: String, default: null })
  returnRequestId?: string | null;

  @Prop({
    type: {
      amount: { type: Number, required: true },
      currency: { type: String, required: true, default: 'INR' },
    },
    required: true,
  })
  amount!: Money;

  @Prop({ required: true })
  reason!: string;

  @Prop({
    required: true,
    enum: ['pending', 'succeeded', 'failed', 'cancelled'],
    default: 'pending',
    index: true,
  })
  status!: 'pending' | 'succeeded' | 'failed' | 'cancelled';

  @Prop({ required: true, unique: true })
  idempotencyKey!: string;

  @Prop({ type: String, default: null })
  providerReference?: string | null;

  @Prop({ required: true })
  initiatedBy!: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const RefundSchema = SchemaFactory.createForClass(Refund);