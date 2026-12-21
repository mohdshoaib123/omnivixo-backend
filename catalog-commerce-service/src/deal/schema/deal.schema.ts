import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export type DiscountType = 'percent' | 'fixed';
export type DealKind = 'flash' | 'today' | 'trending' | 'regular';
export type DealStatus = 'active' | 'inactive';


/**
 * A deal gives a discount on some products for a limited time.
 *
 * Which products are in the deal?
 *   1. If productIds is filled -> exactly those products.
 *   2. Otherwise -> all active products of categoryId and/or brandId.
 */
@Schema({ collection: 'deals', timestamps: true })
export class Deal {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ default: '' })
  description: string;

  // Which section of the Deals page: Flash / Today / Trending / normal
  @Prop({ enum: ['flash', 'today', 'trending', 'regular'], default: 'regular' })
  kind: DealKind;

  @Prop({ type: [Types.ObjectId], default: [] })
  productIds: Types.ObjectId[];

  @Prop({ type: Types.ObjectId })
  categoryId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId })
  brandId?: Types.ObjectId;

  // percent: discountValue is 1-90 (10 = 10% off)
  // fixed  : discountValue is in minor units (5000 = INR 50 off)
  @Prop({ enum: ['percent', 'fixed'], required: true })
  discountType: DiscountType;

  @Prop({ required: true, min: 1 })
  discountValue: number;

  @Prop({ required: true })
  startsAt: Date;

  @Prop({ required: true })
  endsAt: Date;

  // A deal is live only when status is active AND now is between startsAt and endsAt
  @Prop({ enum: ['active', 'inactive'], default: 'active' })
  status: DealStatus;
}

export const DealSchema = SchemaFactory.createForClass(Deal);