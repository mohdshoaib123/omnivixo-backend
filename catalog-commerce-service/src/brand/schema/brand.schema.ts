
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
 
export type BrandStatus = 'active' | 'inactive';
 
@Schema({ collection: 'brands', timestamps: true })
export class Brand {
  @Prop({ required: true, trim: true })
  name: string;
 
  // URL friendly name, e.g. "boat". Must be unique.
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  slug: string;
 
  @Prop()
  logoUrl?: string;
 
  // inactive = hidden from the shop filters, but old products keep their brandId
  @Prop({ enum: ['active', 'inactive'], default: 'active' })
  status: BrandStatus;
}
 
export const BrandSchema = SchemaFactory.createForClass(Brand);
 