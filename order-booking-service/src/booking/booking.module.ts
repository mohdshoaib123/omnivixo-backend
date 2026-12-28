import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AssignmentsModule } from '../assignments/assignments.module';
import { BOOKING_DELIVERY_CONNECTION } from '../common/constants/booking-delivery.constants';
import { AvailabilityService } from './availability.service';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { VendorBookingsController } from './vendor-bookings.controller';
import {
  ProviderAvailability,
  ProviderAvailabilitySchema,
} from './schemas/provider-availability.schema';
import { ServiceBooking, ServiceBookingSchema } from './schemas/service-booking.schema';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: ProviderAvailability.name, schema: ProviderAvailabilitySchema },
        { name: ServiceBooking.name, schema: ServiceBookingSchema },
      ],
      BOOKING_DELIVERY_CONNECTION,
    ),
    AssignmentsModule,
  ],
  controllers: [BookingsController, VendorBookingsController],
  providers: [BookingsService, AvailabilityService],
  exports: [BookingsService, AvailabilityService],
})
export class BookingsModule {}
