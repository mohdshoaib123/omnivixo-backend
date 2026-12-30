import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type PaymentAttemptDocument = HydratedDocument<PaymentAttempt>;

@Schema({ collection: 'payment_attempts', timestamps: true })
export class PaymentAttempt {
  @Prop({ required: true, index: true })
  paymentId!: string;

  @Prop({ required: true, min: 1 })
  attemptNumber!: number;

  @Prop({ required: true, enum: ['cod', 'razorpay', 'stripe'] })
  provider!: 'cod' | 'razorpay' | 'stripe';

  @Prop({
    required: true,
    enum: ['created', 'requires_action', 'succeeded', 'failed'],
    default: 'created',
  })
  status!: 'created' | 'requires_action' | 'succeeded' | 'failed';

  @Prop({ type: String, default: '' })
  providerReference!: string;

  @Prop({ required: true })
  idempotencyKey!: string;

  @Prop({ type: String, default: null })
  failureCode?: string | null;

  @Prop({ type: String, default: null })
  failureMessage?: string | null;
}

export const PaymentAttemptSchema =
  SchemaFactory.createForClass(PaymentAttempt);