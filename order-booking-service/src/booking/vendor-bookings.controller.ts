import { Body, Controller, Get, Param, Patch, Put, Query } from '@nestjs/common';
import { Role } from '../common/constants/roles.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { AvailabilityService } from './availability.service';
import { BookingsService } from './bookings.service';
import { ListBookingsQueryDto } from './dto/list-bookings-query.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';
import { UpsertAvailabilityDto } from './dto/upsert-availability.dto';

@Controller('vendor')
@Roles(Role.VENDOR, Role.SMART_ADMIN, Role.SUPER_ADMIN)
export class VendorBookingsController {
  constructor(
    private readonly bookingsService: BookingsService,
    private readonly availabilityService: AvailabilityService,
  ) {}

  @Get('bookings')
  listVendorBookings(
    @CurrentUser() user: AuthUser,
    @Query() query: ListBookingsQueryDto,
  ) {
    const providerId = user.vendorId ?? user.id;
    return this.bookingsService.listProviderBookings(providerId, query);
  }

  @Get('bookings/summary')
  getVendorBookingSummary(@CurrentUser() user: AuthUser) {
    const providerId = user.vendorId ?? user.id;
    return this.bookingsService.getVendorBookingDashboardSummary(providerId);
  }

  @Patch('bookings/:id/status')
  updateVendorBookingStatus(
    @CurrentUser() user: AuthUser,
    @Param('id') bookingId: string,
    @Body() dto: UpdateBookingStatusDto,
  ) {
    const providerId = user.vendorId ?? user.id;
    return this.bookingsService.updateProviderBookingStatus(bookingId, providerId, dto, user);
  }

  @Get('availability')
  getVendorAvailability(
    @CurrentUser() user: AuthUser,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const providerId = user.vendorId ?? user.id;
    return this.availabilityService.getProviderAvailability(providerId, from, to);
  }

  @Put('availability')
  upsertVendorAvailability(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpsertAvailabilityDto,
  ) {
    const providerId = user.vendorId ?? user.id;
    return this.availabilityService.upsertProviderAvailability(providerId, dto);
  }
}
