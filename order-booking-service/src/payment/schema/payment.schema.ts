import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import type { Money } from '../../common/types/common.types.js';

export type PaymentDocument = HydratedDocument<Payment>;

export const PAYMENT_STATUSES = [
  'pending',
  'requires_action',
  'authorized',
  'captured',
  'failed',
  'cancelled',
  'partially_refunded',
  'refunded',
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type PaymentMethod = 'cod' | 'razorpay' | 'stripe';

@Schema({ collection: 'payments', timestamps: true })
export class Payment {
  @Prop({ required: true, unique: true, index: true })
  paymentRef!: string;

  @Prop({ required: true, index: true })
  orderId!: string;

  @Prop({ required: true, index: true })
  customerId!: string;

  @Prop({
    type: {
      amount: { type: Number, required: true },
      currency: { type: String, required: true, default: 'INR' },
    },
    required: true,
  })
  amount!: Money;

  @Prop({ type: Number, required: true, default: 0, min: 0 })
  capturedAmount!: number;

  @Prop({ type: Number, required: true, default: 0, min: 0 })
  refundedAmount!: number;

  @Prop({ required: true, enum: ['cod', 'razorpay', 'stripe'] })
  method!: PaymentMethod;

  @Prop({ required: true, enum: ['cod', 'razorpay', 'stripe'] })
  provider!: PaymentMethod;

  @Prop({
    required: true,
    enum: PAYMENT_STATUSES,
    default: 'pending',
    index: true,
  })
  status!: PaymentStatus;

  @Prop({ type: String, unique: true, sparse: true })
  idempotencyKey?: string;

  @Prop({ type: String, index: true, sparse: true })
  providerOrderId?: string;

  @Prop({ type: String, default: '' })
  providerReferenceEncrypted!: string;

  @Prop({
    type: [
      {
        vendorId: { type: String, required: true },
        vendorName: { type: String, required: true },
        commissionBaseMinor: { type: Number, required: true },
        vendorFundedDiscountMinor: { type: Number, default: 0 },
        commissionBasisPoints: { type: Number, required: true },
      },
    ],
    default: [],
  })
  vendorSplits!: Array<{
    vendorId: string;
    vendorName: string;
    commissionBaseMinor: number;
    vendorFundedDiscountMinor: number;
    commissionBasisPoints: number;
  }>;

  @Prop({ type: String, default: null })
  failureCode?: string | null;

  @Prop({ type: String, default: null })
  failureMessage?: string | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);