import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export type TaxAppliesTo = 'merchandise' | 'delivery';

@Schema({ collection: 'tax_rules', timestamps: true })
export class TaxRule {
  // "GST 18% electronics"
  @Prop({ required: true, trim: true })
  name: string;

  // "*" = everywhere, or a country code like "IN" (matched with the address country)
  @Prop({ required: true, default: '*' })
  regionCode: string;

  // Only products of this category. Empty = all categories.
  @Prop({ type: Types.ObjectId })
  categoryId?: Types.ObjectId;

  // 1800 = 18%
  @Prop({ required: true, min: 0, max: 10000 })
  rateBasisPoints: number;

  // true  = the price already CONTAINS the tax (shown in the quote, not added again)
  // false = the tax is ADDED on top of the price
  @Prop({ default: true })
  taxInclusive: boolean;

  // Tax on the goods, or tax on the delivery fee
  @Prop({ enum: ['merchandise', 'delivery'], default: 'merchandise' })
  appliesTo: TaxAppliesTo;

  @Prop({ required: true })
  startsAt: Date;

  // Empty = no end date
  @Prop()
  endsAt?: Date;

  @Prop({ enum: ['active', 'inactive'], default: 'active' })
  status: string;

  createdAt: Date;
  updatedAt: Date;
}

export const TaxRuleSchema = SchemaFactory.createForClass(TaxRule);

TaxRuleSchema.index({ status: 1, appliesTo: 1 });