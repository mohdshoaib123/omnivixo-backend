import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { PointSchema } from '../../shop/schema/shop.schema.js';


/* A saved delivery address of a customer.
   (An order stores a COPY of the address, so editing or deleting a
    saved address never changes an old order.) */
@Schema({ collection: 'addresses', timestamps: true })
export class Address {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  customerId: Types.ObjectId;

  // "Home", "Work" ...
  @Prop({ default: 'Home', trim: true })
  label: string;

  // Who receives the parcel
  @Prop({ required: true, trim: true })
  recipient: string;

  @Prop({ required: true })
  phone: string;

  @Prop({ required: true, trim: true })
  line1: string;

  @Prop({ trim: true })
  line2?: string;

  @Prop({ required: true, trim: true })
  city: string;

  @Prop({ required: true, trim: true })
  region: string; // state

  @Prop({ required: true })
  postalCode: string;

  @Prop({ default: 'IN' })
  country: string;

  // Optional map position, GeoJSON [longitude, latitude]
  @Prop({ type: PointSchema })
  location?: { type: 'Point'; coordinates: [number, number] };

  // Exactly one address of a customer is the default
  @Prop({ default: false })
  isDefault: boolean;

  createdAt: Date;
  updatedAt: Date;
}

export const AddressSchema = SchemaFactory.createForClass(Address);