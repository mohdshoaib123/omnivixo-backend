import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import type { Money } from '../../common/types/common.types.js';

export type PayoutRequestDocument = HydratedDocument<PayoutRequest>;

@Schema({ collection: 'payouts', timestamps: true })
export class PayoutRequest {
  @Prop({ required: true, unique: true, index: true })
  payoutRef!: string;

  @Prop({ required: true, index: true })
  vendorId!: string;

  @Prop({ type: [String], default: [] })
  earningIds!: string[];

  @Prop({
    type: {
      amount: { type: Number, required: true },
      currency: { type: String, required: true, default: 'INR' },
    },
    required: true,
  })
  amount!: Money;

  @Prop({
    required: true,
    enum: ['requested', 'processing', 'settled', 'failed'],
    default: 'requested',
    index: true,
  })
  status!: 'requested' | 'processing' | 'settled' | 'failed';

  @Prop({ type: String, unique: true, sparse: true })
  idempotencyKey?: string;

  @Prop({ type: String, default: null })
  bankAccountRef?: string | null;

  @Prop({ type: String, default: null })
  providerReference?: string | null;

  @Prop({ type: Date, required: true })
  requestedAt!: Date;

  @Prop({ type: Date, default: null })
  settledAt?: Date | null;

  @Prop({ type: String, default: null })
  failureReason?: string | null;
}

export const PayoutRequestSchema = SchemaFactory.createForClass(PayoutRequest);