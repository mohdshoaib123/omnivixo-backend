import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { BookingAssignmentStatus } from '../../common/constants/booking-delivery.constants';

@Schema({ collection: 'booking_assignments', timestamps: true })
export class BookingAssignment {
  @Prop({ required: true, unique: true })
  bookingId!: string;

  @Prop({ required: true })
  providerId!: string;

  @Prop({ required: true })
  assignedBy!: string;

  @Prop({
    type: String,
    enum: Object.values(BookingAssignmentStatus),
    default: BookingAssignmentStatus.ASSIGNED,
  })
  status!: BookingAssignmentStatus;

  @Prop({ required: true })
  assignedAt!: Date;

  @Prop()
  acceptedAt?: Date;

  @Prop()
  rejectedAt?: Date;

  @Prop()
  notes?: string;
}

export type BookingAssignmentDocument = HydratedDocument<BookingAssignment>;

export const BookingAssignmentSchema = SchemaFactory.createForClass(BookingAssignment);
BookingAssignmentSchema.index({ providerId: 1, status: 1, createdAt: -1 });
