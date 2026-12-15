import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Schema as MongooseSchema } from "mongoose";

/**
 * Top-level schemas (jo apna collection banate hain) me use karo:
 *   @Schema(timestamps)
 */
export const timestamps = { timestamps: true, versionKey: false } as const;

@Schema({ _id: false })
export class Money {
  @Prop({
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: Number.isSafeInteger,
      message: "Money amount must be an integer in the currency's minor unit",
    },
  })
  amount: number;

  @Prop({
    type: String,
    required: true,
    uppercase: true,
    minlength: 3,
    maxlength: 3,
    default: "INR",
  })
  currency: string;
}
export const MoneySchema = SchemaFactory.createForClass(Money);

@Schema({ _id: false })
export class MediaAsset {
  @Prop({ type: String, required: true, trim: true })
  url: string;

  @Prop({ type: String, trim: true, default: "" })
  alt: string;

  @Prop({ type: String, enum: ["image", "video"], default: "image" })
  kind: "image" | "video";
}
export const MediaAssetSchema = SchemaFactory.createForClass(MediaAsset);

@Schema({ _id: false })
export class GeoPoint {
  @Prop({ type: String, enum: ["Point"], required: true, default: "Point" })
  type: "Point";

  @Prop({
    type: [Number],
    required: true,
    validate: {
      validator: (coordinates: number[]) =>
        coordinates.length === 2 &&
        coordinates[0] >= -180 &&
        coordinates[0] <= 180 &&
        coordinates[1] >= -90 &&
        coordinates[1] <= 90,
      message: "Coordinates must be [longitude, latitude]",
    },
  })
  coordinates: number[];
}
export const GeoPointSchema = SchemaFactory.createForClass(GeoPoint);

@Schema({ _id: false })
export class Address {
  @Prop({ type: String, required: true, trim: true })
  recipient: string;

  @Prop({ type: String, required: true, trim: true })
  phone: string;

  @Prop({ type: String, required: true, trim: true })
  line1: string;

  @Prop({ type: String, trim: true, default: "" })
  line2: string;

  @Prop({ type: String, required: true, trim: true })
  city: string;

  @Prop({ type: String, required: true, trim: true })
  state: string;

  @Prop({ type: String, required: true, trim: true })
  postalCode: string;

  @Prop({ type: String, required: true, trim: true, default: "India" })
  country: string;

  @Prop({ type: GeoPointSchema, required: false })
  location?: GeoPoint;
}
export const AddressSchema = SchemaFactory.createForClass(Address);

@Schema({ _id: false })
export class StatusHistory {
  @Prop({ type: String, required: true, trim: true })
  status: string;

  @Prop({ type: String, trim: true, default: "" })
  note: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, required: false })
  changedBy?: MongooseSchema.Types.ObjectId;

  @Prop({ type: Date, required: true, default: Date.now })
  changedAt: Date;
}
export const StatusHistorySchema = SchemaFactory.createForClass(StatusHistory);