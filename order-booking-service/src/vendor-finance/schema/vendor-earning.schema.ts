import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import type { Money } from '../../common/types/common.types.js';

export type VendorEarningDocument = HydratedDocument<VendorEarning>;

@Schema({ collection: 'vendor_earnings', timestamps: true })
export class VendorEarning {
  @Prop({ required: true, index: true })
  vendorId!: string;

  @Prop({ required: true, index: true })
  orderId!: string;

  @Prop({
    type: {
      amount: { type: Number, required: true },
      currency: { type: String, required: true, default: 'INR' },
    },
    required: true,
  })
  grossAmount!: Money;

  @Prop({
    type: {
      amount: { type: Number, required: true },
      currency: { type: String, required: true, default: 'INR' },
    },
    default: { amount: 0, currency: 'INR' },
  })
  vendorFundedDiscount!: Money;

  @Prop({ required: true, min: 0, max: 5000 })
  commissionBasisPoints!: number;

  @Prop({
    type: {
      amount: { type: Number, required: true },
      currency: { type: String, required: true, default: 'INR' },
    },
    required: true,
  })
  commissionAmount!: Money;

  @Prop({
    type: {
      amount: { type: Number, required: true },
      currency: { type: String, required: true, default: 'INR' },
    },
    required: true,
  })
  netAmount!: Money;

  @Prop({
    required: true,
    enum: ['pending', 'available', 'settled', 'reversed'],
    default: 'pending',
    index: true,
  })
  status!: 'pending' | 'available' | 'settled' | 'reversed';

  @Prop({ type: String, default: null, index: true })
  settlementId?: string | null;

  createdAt?: Date;
}

export const VendorEarningSchema = SchemaFactory.createForClass(VendorEarning);
VendorEarningSchema.index({ vendorId: 1, orderId: 1 }, { unique: true });