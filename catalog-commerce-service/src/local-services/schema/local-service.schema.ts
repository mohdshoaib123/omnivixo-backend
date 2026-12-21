import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { OpeningHour, OpeningHourSchema } from '../../shop/schema/shop.schema.js';


export type LocalServiceStatus = 'draft' | 'active' | 'archived';

/* One line of "what is included", e.g. { title: "Gas refill", text: "...", icon: "gas" } */
@Schema({ _id: false })
export class IncludedItem {
  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ default: '' })
  text: string;

  @Prop()
  icon?: string;
}
export const IncludedItemSchema = SchemaFactory.createForClass(IncludedItem);

/* A home service, e.g. "AC repair", "Plumber", "House cleaning".
   (Class is called LocalService because "Service" is too general a name.) */
@Schema({ collection: 'services', timestamps: true })
export class LocalService {
  // The provider (a vendor account)
  @Prop({ type: Types.ObjectId, required: true, index: true })
  vendorId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  // URL friendly name, e.g. "ac-repair-bareilly". Must be unique.
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  slug: string;

  @Prop({ default: '' })
  description: string;

  // A category whose kind is "service"
  @Prop({ type: Types.ObjectId, required: true })
  categoryId: Types.ObjectId;

  // Short bullet points: "Same day visit", "30 day warranty"
  @Prop({ type: [String], default: [] })
  features: string[];

  @Prop({ type: [IncludedItemSchema], default: [] })
  includes: IncludedItem[];

  // How long one booking takes
  @Prop({ required: true, min: 15 })
  durationMinutes: number;

  // Price in minor units (paise). INR 499.00 is stored as 49900
  @Prop({ required: true, min: 0 })
  startingPrice: number;

  @Prop({ default: 'INR' })
  currency: string;

  @Prop({ type: [String], default: [] })
  images: string[];

  // Days and times the provider works
  @Prop({ type: [OpeningHourSchema], default: [] })
  workingHours: OpeningHour[];

  // Cities where the provider goes, e.g. ["Bareilly", "Pilibhit"]
  @Prop({ type: [String], default: [], index: true })
  serviceCities: string[];

  // draft    = vendor is still editing (not visible)
  // active   = visible to customers
  // archived = hidden (kept for old bookings)
  @Prop({ enum: ['draft', 'active', 'archived'], default: 'draft' })
  status: LocalServiceStatus;
}

export const LocalServiceSchema = SchemaFactory.createForClass(LocalService);

