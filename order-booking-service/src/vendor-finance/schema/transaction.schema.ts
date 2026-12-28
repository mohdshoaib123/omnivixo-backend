import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import type { Money } from '../../common/types/common.types.js';

export type TransactionDocument = HydratedDocument<Transaction>;

@Schema({ collection: 'transactions', timestamps: true })
export class Transaction {
  @Prop({ required: true, unique: true, index: true })
  transactionRef!: string;

  @Prop({ type: String, default: null, index: true })
  paymentId?: string | null;

  @Prop({ type: String, default: null, index: true })
  orderId?: string | null;

  @Prop({ required: true, index: true })
  partyId!: string;

  @Prop({ required: true })
  partyName!: string;

  @Prop({ required: true, enum: ['customer', 'vendor', 'platform'] })
  partyType!: 'customer' | 'vendor' | 'platform';

  @Prop({
    required: true,
    enum: ['payment', 'commission', 'payout', 'refund'],
    index: true,
  })
  type!: 'payment' | 'commission' | 'payout' | 'refund';

  @Prop({
    type: {
      amount: { type: Number, required: true },
      currency: { type: String, required: true, default: 'INR' },
    },
    required: true,
  })
  amount!: Money;

  @Prop({
    type: {
      amount: { type: Number, required: true },
      currency: { type: String, required: true, default: 'INR' },
    },
    default: { amount: 0, currency: 'INR' },
  })
  commissionAmount!: Money;

  @Prop({ required: true, default: 'cod' })
  method!: string;

  @Prop({
    required: true,
    enum: ['success', 'pending', 'failed'],
    default: 'pending',
    index: true,
  })
  status!: 'success' | 'pending' | 'failed';

  @Prop({ type: String, default: null })
  providerReference?: string | null;

  createdAt?: Date;
}

export const TransactionSchema = SchemaFactory.createForClass(Transaction);
TransactionSchema.index({ createdAt: -1, type: 1, status: 1 });