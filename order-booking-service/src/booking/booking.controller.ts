import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { Role } from '../common/constants/roles.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public, Roles } from '../common/decorators/roles.decorator';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { AvailabilityService } from './availability.service';
import { BookingsService } from './bookings.service';
import { AvailabilityQueryDto } from './dto/availability-query.dto';
import { CancelBookingDto } from './dto/cancel-booking.dto';
import { CreateBookingDto } from './dto/create-booking.dto';
import { ListBookingsQueryDto } from './dto/list-bookings-query.dto';
import { RescheduleBookingDto } from './dto/reschedule-booking.dto';

@Controller()
export class BookingsController {
  constructor(
    private readonly bookingsService: BookingsService,
    private readonly availabilityService: AvailabilityService,
  ) {}

  @Public()
  @Get('catalog/services/:id/availability')
  getServiceAvailability(
    @Param('id') serviceId: string,
    @Query() query: AvailabilityQueryDto,
  ) {
    return this.availabilityService.getServiceAvailability(serviceId, query);
  }

  @Roles(Role.CUSTOMER, Role.SMART_ADMIN, Role.SUPER_ADMIN)
  @Post('bookings')
  createBooking(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateBookingDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    if (!idempotencyKey?.trim()) {
      throw new BadRequestException('Idempotency-Key header is required');
    }
    return this.bookingsService.createBooking(user, idempotencyKey.trim(), dto);
  }

  @Roles(Role.CUSTOMER, Role.SMART_ADMIN, Role.SUPER_ADMIN)
  @Get('bookings')
  listCustomerBookings(
    @CurrentUser() user: AuthUser,
    @Query() query: ListBookingsQueryDto,
  ) {
    return this.bookingsService.listCustomerBookings(user.id, query);
  }

  @Roles(Role.CUSTOMER, Role.VENDOR, Role.SMART_ADMIN, Role.SUPER_ADMIN)
  @Get('bookings/:id')
  getBooking(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookingsService.getBookingById(id, user);
  }

  @Roles(Role.CUSTOMER, Role.VENDOR, Role.SMART_ADMIN, Role.SUPER_ADMIN)
  @Post('bookings/:id/cancel')
  cancelBooking(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: CancelBookingDto,
  ) {
    return this.bookingsService.cancelBooking(id, user, dto);
  }

  @Roles(Role.CUSTOMER, Role.VENDOR, Role.SMART_ADMIN, Role.SUPER_ADMIN)
  @Post('bookings/:id/reschedule')
  rescheduleBooking(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: RescheduleBookingDto,
  ) {
    return this.bookingsService.rescheduleBooking(id, user, dto);
  }
}
