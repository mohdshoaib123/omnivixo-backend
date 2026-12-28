import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { SELLER_TYPES } from './vendor-application.schema.js';

export type VendorProfileDocument = HydratedDocument<VendorProfile>;

export const VENDOR_STATUSES = [
  'active',
  'pending',
  'suspended',
  'rejected',
] as const;

export const KYC_STATUSES = ['pending', 'verified', 'rejected'] as const;

@Schema({ collection: 'vendors', timestamps: true })
export class VendorProfile {
  @Prop({ type: String, default: null, index: true })
  userId?: string | null;

  @Prop({ type: String, default: null, index: true })
  applicationId?: string | null;

  @Prop({ required: true, trim: true })
  businessName!: string;

  @Prop({ required: true, trim: true })
  ownerName!: string;

  @Prop({ required: true, lowercase: true, trim: true, index: true })
  email!: string;

  @Prop({ required: true, trim: true })
  phone!: string;

  @Prop({ required: true, enum: SELLER_TYPES, index: true })
  vendorType!: (typeof SELLER_TYPES)[number];

  @Prop({ required: true, trim: true })
  category!: string;

  @Prop({ required: true, trim: true, index: true })
  city!: string;

  @Prop({ type: String, uppercase: true, trim: true, default: '' })
  gstin?: string;

  @Prop({
    required: true,
    enum: KYC_STATUSES,
    default: 'pending',
    index: true,
  })
  kycStatus!: (typeof KYC_STATUSES)[number];

  @Prop({ type: [String], default: [] })
  documentRefs!: string[];

  @Prop({ type: [String], default: [] })
  shopIds!: string[];

  @Prop({ type: [String], default: [] })
  serviceIds!: string[];

  // Basis points: 850 = 8.5%, 1200 = 12%
  @Prop({ type: Number, required: true, default: 850, min: 0, max: 5000 })
  commissionBasisPoints!: number;

  @Prop({
    required: true,
    enum: VENDOR_STATUSES,
    default: 'pending',
    index: true,
  })
  status!: (typeof VENDOR_STATUSES)[number];

  @Prop({ type: String, default: null })
  reviewedBy?: string | null;

  @Prop({ type: Date, default: null })
  reviewedAt?: Date | null;

  @Prop({ type: String, default: null })
  reviewReason?: string | null;

  createdAt?: Date;
  updatedAt?: Date;
}

export const VendorProfileSchema = SchemaFactory.createForClass(VendorProfile);