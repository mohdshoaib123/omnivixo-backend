import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { BookingStatus } from '../../common/constants/booking-delivery.constants';

@Schema({ _id: false })
export class BookingSlotSnapshot {
  @Prop({ required: true })
  slotId!: string;

  @Prop({ required: true })
  date!: string;

  @Prop({ required: true })
  label!: string;

  @Prop({ required: true })
  startAt!: Date;

  @Prop({ required: true })
  endAt!: Date;

  @Prop({ required: true })
  timezone!: string;
}

@Schema({ _id: false })
export class BookingAddressSnapshot {
  @Prop()
  addressId?: string;

  @Prop({ required: true })
  fullName!: string;

  @Prop({ required: true })
  phone!: string;

  @Prop({ required: true })
  line1!: string;

  @Prop()
  line2?: string;

  @Prop({ required: true })
  city!: string;

  @Prop()
  region?: string;

  @Prop({ required: true })
  postalCode!: string;

  @Prop({ default: 'IN' })
  country?: string;
}

@Schema({ _id: false })
export class BookingPriceSnapshot {
  @Prop({ required: true, min: 0 })
  unitAmount!: number;

  @Prop({ required: true, min: 0 })
  totalAmount!: number;

  @Prop({ required: true, default: 'INR' })
  currency!: string;
}

@Schema({ _id: false })
export class BookingServiceSnapshot {
  @Prop({ required: true })
  name!: string;

  @Prop()
  categoryName?: string;

  @Prop({ required: true, min: 1 })
  durationMinutes!: number;
}

@Schema({ _id: false })
export class BookingStatusHistoryEntry {
  @Prop({ type: String, enum: Object.values(BookingStatus), required: true })
  status!: BookingStatus;

  @Prop({ required: true })
  at!: Date;

  @Prop({ required: true })
  actorId!: string;

  @Prop({ required: true })
  actorRole!: string;

  @Prop()
  note?: string;
}

@Schema({ collection: 'service_bookings', timestamps: true })
export class ServiceBooking {
  @Prop({ required: true, unique: true })
  bookingNumber!: string;

  @Prop({ required: true })
  customerId!: string;

  @Prop({ required: true })
  serviceId!: string;

  @Prop({ required: true })
  providerId!: string;

  @Prop()
  vendorId?: string;

  @Prop({ type: BookingServiceSnapshot, required: true })
  serviceSnapshot!: BookingServiceSnapshot;

  @Prop({ type: BookingSlotSnapshot, required: true })
  slot!: BookingSlotSnapshot;

  @Prop({ required: true, min: 1, max: 10, default: 1 })
  quantity!: number;

  @Prop({ type: BookingAddressSnapshot, required: true })
  addressSnapshot!: BookingAddressSnapshot;

  @Prop({ type: BookingPriceSnapshot, required: true })
  price!: BookingPriceSnapshot;

  @Prop({
    type: String,
    enum: Object.values(BookingStatus),
    default: BookingStatus.REQUESTED,
  })
  status!: BookingStatus;

  @Prop({ type: [BookingStatusHistoryEntry], default: [] })
  statusHistory!: BookingStatusHistoryEntry[];

  @Prop()
  cancellationReason?: string;

  @Prop()
  cancelledAt?: Date;

  @Prop()
  completedAt?: Date;

  @Prop({ required: true })
  idempotencyKey!: string;
}

export type ServiceBookingDocument = HydratedDocument<ServiceBooking>;

export const ServiceBookingSchema = SchemaFactory.createForClass(ServiceBooking);
ServiceBookingSchema.index({ customerId: 1, createdAt: -1 });
ServiceBookingSchema.index({ customerId: 1, idempotencyKey: 1 }, { unique: true });
ServiceBookingSchema.index({ providerId: 1, 'slot.startAt': 1 });
ServiceBookingSchema.index({ status: 1, createdAt: -1 });
