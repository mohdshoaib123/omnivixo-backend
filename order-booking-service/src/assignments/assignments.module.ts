import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ServiceBooking,
  ServiceBookingSchema,
} from '../bookings/schemas/service-booking.schema';
import { BOOKING_DELIVERY_CONNECTION } from '../common/constants/booking-delivery.constants';
import { AssignmentsController } from './assignments.controller';
import { AssignmentsService } from './assignments.service';
import {
  BookingAssignment,
  BookingAssignmentSchema,
} from './schemas/booking-assignment.schema';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: BookingAssignment.name, schema: BookingAssignmentSchema },
        { name: ServiceBooking.name, schema: ServiceBookingSchema },
      ],
      BOOKING_DELIVERY_CONNECTION,
    ),
  ],
  controllers: [AssignmentsController],
  providers: [AssignmentsService],
  exports: [AssignmentsService],
})
export class AssignmentsModule {}
