import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { SlotStatus } from '../../common/constants/booking-delivery.constants';

@Schema({ _id: false })
export class AvailabilitySlot {
  @Prop({ required: true })
  slotId!: string;

  @Prop({ required: true })
  label!: string;

  @Prop({ required: true })
  startAt!: Date;

  @Prop({ required: true })
  endAt!: Date;

  @Prop({ required: true, min: 1, default: 1 })
  capacity!: number;

  @Prop({ required: true, min: 0, default: 0 })
  bookedCount!: number;

  @Prop({ type: String, enum: Object.values(SlotStatus), default: SlotStatus.AVAILABLE })
  status!: SlotStatus;
}

export const AvailabilitySlotSchema = SchemaFactory.createForClass(AvailabilitySlot);

@Schema({ collection: 'provider_availability', timestamps: true })
export class ProviderAvailability {
  @Prop({ required: true, index: true })
  providerId!: string;

  @Prop({ required: true, match: /^\d{4}-\d{2}-\d{2}$/ })
  date!: string; // YYYY-MM-DD

  @Prop({ required: true, default: 'Asia/Kolkata' })
  timezone!: string;

  @Prop({ type: [AvailabilitySlotSchema], default: [] })
  slots!: AvailabilitySlot[];
}

export type ProviderAvailabilityDocument = HydratedDocument<ProviderAvailability>;

export const ProviderAvailabilitySchema = SchemaFactory.createForClass(ProviderAvailability);
ProviderAvailabilitySchema.index({ providerId: 1, date: 1 }, { unique: true });
ProviderAvailabilitySchema.index({ 'slots.slotId': 1 });
