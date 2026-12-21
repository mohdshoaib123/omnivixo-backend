import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';

export type ShopStatus = 'active' | 'inactive';
export type VerificationStatus = 'pending' | 'verified' | 'rejected';

/* ------------------------------------------------------------------ */
/* Small pieces used inside a shop                                     */
/* ------------------------------------------------------------------ */

@Schema({ _id: false })
export class ShopAddress {
  @Prop({ required: true, trim: true })
  line1: string;

  @Prop({ required: true, trim: true })
  city: string;

  @Prop({ required: true, trim: true })
  region: string; // state

  @Prop({ required: true, trim: true })
  postalCode: string;

  @Prop({ default: 'IN' })
  country: string;
}
export const ShopAddressSchema = SchemaFactory.createForClass(ShopAddress);

// One opening slot. A shop can have many (e.g. Mon 09:00-13:00 and Mon 16:00-21:00)
@Schema({ _id: false })
export class OpeningHour {
  @Prop({ required: true, min: 0, max: 6 })
  day: number; // 0 = Sunday ... 6 = Saturday

  @Prop({ required: true })
  open: string; // "09:00" (24 hour)

  @Prop({ required: true })
  close: string; // "21:00"
}
export const OpeningHourSchema = SchemaFactory.createForClass(OpeningHour);

// GeoJSON point. MongoDB wants [longitude, latitude] (longitude FIRST).
export const PointSchema = new MongooseSchema(
  {
    type: { type: String, enum: ['Point'], required: true },
    coordinates: { type: [Number], required: true },
  },
  { _id: false },
);

/* ------------------------------------------------------------------ */
/* Shop                                                                */
/* ------------------------------------------------------------------ */

@Schema({ collection: 'shops', timestamps: true })
export class Shop {
  // The vendor who owns this shop
  @Prop({ type: Types.ObjectId, required: true, index: true })
  vendorId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  // URL friendly name, e.g. "sharma-electronics". Must be unique.
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  slug: string;

  @Prop({ default: '' })
  description: string;

  @Prop({ type: Types.ObjectId, required: true })
  categoryId: Types.ObjectId;

  @Prop({ type: ShopAddressSchema, required: true })
  address: ShopAddress;

  // Needed for the "nearby shops" search.
  // (Kept at top level, not inside address, so updating the address
  //  never wipes the location by mistake.)
  @Prop({ type: PointSchema, required: true })
  location: { type: 'Point'; coordinates: [number, number] };

  // Pictures
  @Prop() logoUrl?: string;
  @Prop() coverUrl?: string;
  @Prop({ type: [String], default: [] }) images: string[];

  @Prop({ type: [OpeningHourSchema], default: [] })
  openingHours: OpeningHour[];

  // Free text shown on the card, e.g. "30-45 min"
  @Prop() deliveryEstimate?: string;

  // Set by an admin after checking documents
  @Prop({ enum: ['pending', 'verified', 'rejected'], default: 'pending' })
  verificationStatus: VerificationStatus;

  // inactive = hidden from customers
  @Prop({ enum: ['active', 'inactive'], default: 'active' })
  status: ShopStatus;
}

export const ShopSchema = SchemaFactory.createForClass(Shop);
