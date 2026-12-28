import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type VendorApplicationDocument = HydratedDocument<VendorApplication>;

export const SELLER_TYPES = [
  'product_seller',
  'shop_owner',
  'service_provider',
] as const;

export const APPLICATION_STATUSES = [
  'submitted',
  'under_review',
  'approved',
  'rejected',
] as const;

@Schema({ collection: 'vendor_applications', timestamps: true })
export class VendorApplication {
  @Prop({ required: true, unique: true, index: true })
  ref!: string;

  @Prop({ type: String, default: null, index: true })
  userId?: string | null;

  @Prop({ required: true, trim: true })
  businessName!: string;

  @Prop({ required: true, trim: true })
  ownerName!: string;

  @Prop({ required: true, lowercase: true, trim: true, index: true })
  email!: string;

  @Prop({ required: true, trim: true })
  phone!: string;

  @Prop({ required: true, enum: SELLER_TYPES })
  sellerType!: (typeof SELLER_TYPES)[number];

  @Prop({ required: true, trim: true })
  category!: string;

  @Prop({ required: true, trim: true, index: true })
  city!: string;

  @Prop({ type: String, uppercase: true, trim: true, default: '' })
  gstin?: string;

  @Prop({ type: String, trim: true, default: '' })
  website?: string;

  @Prop({ type: String, trim: true, default: '' })
  about?: string;

  @Prop({ type: Date, required: true })
  consentAt!: Date;

  @Prop({
    required: true,
    enum: APPLICATION_STATUSES,
    default: 'submitted',
    index: true,
  })
  status!: (typeof APPLICATION_STATUSES)[number];

  @Prop({ type: String, default: null })
  reviewerId?: string | null;

  @Prop({ type: Date, default: null })
  reviewedAt?: Date | null;

  @Prop({ type: String, default: null })
  rejectionReason?: string | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const VendorApplicationSchema =
  SchemaFactory.createForClass(VendorApplication);