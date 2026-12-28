import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { randomBytes } from 'crypto';
import { Connection, Model, Types } from 'mongoose';
import { AssignmentsService } from '../assignments/assignments.service';
import {
  BOOKING_DELIVERY_CONNECTION,
  BookingAssignmentStatus,
  BookingStatus,
} from '../common/constants/booking-delivery.constants';
import { Role } from '../common/constants/roles.enum';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { PaginatedResult } from '../common/interfaces/money.interface';
import { CatalogClientService } from '../common/services/catalog-client.service';
import { assertBookingTransition } from '../common/utils/state-machine.util';
import { AvailabilityService } from './availability.service';
import { CancelBookingDto } from './dto/cancel-booking.dto';
import { CreateBookingDto } from './dto/create-booking.dto';
import { ListBookingsQueryDto } from './dto/list-bookings-query.dto';
import { RescheduleBookingDto } from './dto/reschedule-booking.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';
import { ServiceBooking, ServiceBookingDocument } from './schemas/service-booking.schema';

type BookingRecord = ServiceBooking & { _id: Types.ObjectId };

@Injectable()
export class BookingsService {
  constructor(
    @InjectConnection(BOOKING_DELIVERY_CONNECTION)
    private readonly connection: Connection,
    @InjectModel(ServiceBooking.name, BOOKING_DELIVERY_CONNECTION)
    private readonly bookingModel: Model<ServiceBookingDocument>,
    private readonly availabilityService: AvailabilityService,
    private readonly assignmentsService: AssignmentsService,
    private readonly catalogClient: CatalogClientService,
  ) {}

  async createBooking(
    user: AuthUser,
    idempotencyKey: string,
    dto: CreateBookingDto,
  ) {
    // Same request dobara aayi to wahi booking wapas do
    const existing = await this.findByKey(user.id, idempotencyKey);
    if (existing) {
      return this.resolveIdempotentBooking(existing, dto);
    }

    if (!dto.addressId && !dto.addressSnapshot) {
      throw new BadRequestException('Either addressId or addressSnapshot is required');
    }

    const service = await this.catalogClient.getServiceById(dto.serviceId);
    if (service.status !== 'active') {
      throw new BadRequestException('Selected service is not currently active');
    }

    const addressSnapshot = dto.addressId
      ? await this.catalogClient.getCustomerAddressById(dto.addressId, user.id)
      : {
          fullName: dto.addressSnapshot!.fullName,
          phone: dto.addressSnapshot!.phone,
          line1: dto.addressSnapshot!.line1,
          line2: dto.addressSnapshot!.line2,
          city: dto.addressSnapshot!.city,
          region: dto.addressSnapshot!.region,
          postalCode: dto.addressSnapshot!.postalCode,
          country: 'IN',
        };

    const quantity = dto.quantity ?? 1;
    const unitAmount = service.startingPrice.amount;
    const totalAmount = unitAmount * quantity;
    const currency = service.startingPrice.currency || 'INR';

    const session = await this.connection.startSession();
    let createdBooking!: ServiceBookingDocument;

    try {
      await session.withTransaction(async () => {
        const { slot, timezone } = await this.availabilityService.reserveSlot(
          service.providerId,
          dto.date,
          dto.slotId,
          quantity,
          session,
        );

        const now = new Date();
        const day = now.toISOString().slice(0, 10).replace(/-/g, '');
        const bookingNumber = `${process.env.BOOKING_NUMBER_PREFIX ?? 'BKG'}-${day}-${randomBytes(4).toString('hex').toUpperCase()}`;

        const [doc] = await this.bookingModel.create(
          [
            {
              bookingNumber,
              customerId: user.id,
              serviceId: service.id,
              providerId: service.providerId,
              vendorId: service.vendorId ?? service.providerId,
              serviceSnapshot: {
                name: service.name,
                categoryName: service.categoryName,
                durationMinutes: service.durationMinutes,
              },
              slot: {
                slotId: slot.slotId,
                date: dto.date,
                label: slot.label,
                startAt: slot.startAt,
                endAt: slot.endAt,
                timezone,
              },
              quantity,
              addressSnapshot: {
                addressId: dto.addressId,
                ...addressSnapshot,
              },
              price: {
                unitAmount,
                totalAmount,
                currency,
              },
              status: BookingStatus.REQUESTED,
              statusHistory: [
                {
                  status: BookingStatus.REQUESTED,
                  at: now,
                  actorId: user.id,
                  actorRole: Role.CUSTOMER,
                  note: 'Booking requested by customer',
                },
              ],
              idempotencyKey,
            },
          ],
          { session },
        );

        await this.assignmentsService.assignProviderToBooking(
          String(doc._id),
          service.providerId,
          user.id,
          session,
        );

        createdBooking = doc;
      });
    } catch (error: any) {
      if (error?.code === 11000) {
        const duplicate = await this.findByKey(user.id, idempotencyKey);
        if (duplicate) {
          return this.resolveIdempotentBooking(duplicate, dto);
        }
        throw new ConflictException('Booking already created, please retry');
      }
      throw error;
    } finally {
      await session.endSession();
    }

    return this.toView(createdBooking.toObject());
  }

  async listCustomerBookings(
    customerId: string,
    query: ListBookingsQueryDto,
  ): Promise<PaginatedResult<Record<string, unknown>>> {
    const filter = this.buildListFilter({ customerId }, query);
    return this.paginateBookings(filter, query.page ?? 1, query.limit ?? 20);
  }

  async listProviderBookings(
    providerId: string,
    query: ListBookingsQueryDto,
  ): Promise<PaginatedResult<Record<string, unknown>>> {
    const filter = this.buildListFilter({ providerId }, query);
    return this.paginateBookings(filter, query.page ?? 1, query.limit ?? 20);
  }

  async getBookingById(bookingId: string, user: AuthUser) {
    const booking = await this.bookingModel.findById(bookingId).lean();
    if (!booking) {
      throw new NotFoundException(`Booking ${bookingId} not found`);
    }
    this.assertCanAccessBooking(booking, user);
    return this.toView(booking);
  }

  async cancelBooking(
    bookingId: string,
    user: AuthUser,
    dto: CancelBookingDto,
  ) {
    const existing = await this.bookingModel.findById(bookingId).lean();
    if (!existing) {
      throw new NotFoundException(`Booking ${bookingId} not found`);
    }
    this.assertCanAccessBooking(existing, user);
    assertBookingTransition(existing.status, BookingStatus.CANCELLED);

    const session = await this.connection.startSession();
    let updated!: ServiceBookingDocument;

    try {
      await session.withTransaction(async () => {
        const fresh = await this.bookingModel.findById(bookingId).session(session);
        if (!fresh) {
          throw new NotFoundException(`Booking ${bookingId} not found`);
        }
        assertBookingTransition(fresh.status, BookingStatus.CANCELLED);

        await this.availabilityService.releaseSlot(
          fresh.providerId,
          fresh.slot.date,
          fresh.slot.slotId,
          fresh.quantity,
          session,
        );

        const now = new Date();
        fresh.status = BookingStatus.CANCELLED;
        fresh.cancelledAt = now;
        fresh.cancellationReason = dto.reason;
        fresh.statusHistory.push({
          status: BookingStatus.CANCELLED,
          at: now,
          actorId: user.id,
          actorRole: user.roles[0] ?? Role.CUSTOMER,
          note: dto.reason ?? 'Cancelled',
        });

        await fresh.save({ session });
        await this.assignmentsService.syncAssignmentStatus(
          bookingId,
          BookingAssignmentStatus.CANCELLED,
          session,
          dto.reason ?? 'Booking cancelled',
        );

        updated = fresh;
      });
    } finally {
      await session.endSession();
    }

    return this.toView(updated.toObject());
  }

  async rescheduleBooking(
    bookingId: string,
    user: AuthUser,
    dto: RescheduleBookingDto,
  ) {
    const existing = await this.bookingModel.findById(bookingId).lean();
    if (!existing) {
      throw new NotFoundException(`Booking ${bookingId} not found`);
    }
    this.assertCanAccessBooking(existing, user);
    assertBookingTransition(existing.status, BookingStatus.RESCHEDULED);

    if (existing.slot.date === dto.date && existing.slot.slotId === dto.slotId) {
      throw new BadRequestException('New slot must differ from the current slot');
    }

    const session = await this.connection.startSession();
    let updated!: ServiceBookingDocument;

    try {
      await session.withTransaction(async () => {
        const fresh = await this.bookingModel.findById(bookingId).session(session);
        if (!fresh) {
          throw new NotFoundException(`Booking ${bookingId} not found`);
        }
        assertBookingTransition(fresh.status, BookingStatus.RESCHEDULED);

        await this.availabilityService.releaseSlot(
          fresh.providerId,
          fresh.slot.date,
          fresh.slot.slotId,
          fresh.quantity,
          session,
        );

        const { slot: nextSlot, timezone } = await this.availabilityService.reserveSlot(
          fresh.providerId,
          dto.date,
          dto.slotId,
          fresh.quantity,
          session,
        );

        const now = new Date();
        fresh.slot = {
          slotId: nextSlot.slotId,
          date: dto.date,
          label: nextSlot.label,
          startAt: nextSlot.startAt,
          endAt: nextSlot.endAt,
          timezone,
        };
        fresh.status = BookingStatus.RESCHEDULED;
        fresh.statusHistory.push({
          status: BookingStatus.RESCHEDULED,
          at: now,
          actorId: user.id,
          actorRole: user.roles[0] ?? Role.CUSTOMER,
          note: dto.note ?? `Rescheduled to ${dto.date} (${nextSlot.label})`,
        });

        await fresh.save({ session });
        await this.assignmentsService.syncAssignmentStatus(
          bookingId,
          BookingAssignmentStatus.ASSIGNED,
          session,
          `Rescheduled to ${dto.date} (${nextSlot.label})`,
        );

        updated = fresh;
      });
    } finally {
      await session.endSession();
    }

    return this.toView(updated.toObject());
  }

  async updateProviderBookingStatus(
    bookingId: string,
    providerId: string,
    dto: UpdateBookingStatusDto,
    user: AuthUser,
  ) {
    const existing = await this.bookingModel.findById(bookingId).lean();
    if (!existing) {
      throw new NotFoundException(`Booking ${bookingId} not found`);
    }

    const isAdmin =
      user.roles.includes(Role.SMART_ADMIN) || user.roles.includes(Role.SUPER_ADMIN);
    if (!isAdmin && existing.providerId !== providerId) {
      throw new ForbiddenException('You do not own this booking');
    }

    if (dto.status === BookingStatus.CANCELLED) {
      return this.cancelBooking(bookingId, user, { reason: dto.note });
    }

    assertBookingTransition(existing.status, dto.status);

    const session = await this.connection.startSession();
    let updated!: ServiceBookingDocument;

    try {
      await session.withTransaction(async () => {
        const booking = await this.bookingModel.findById(bookingId).session(session);
        if (!booking) {
          throw new NotFoundException(`Booking ${bookingId} not found`);
        }
        assertBookingTransition(booking.status, dto.status);

        const now = new Date();
        booking.status = dto.status;
        if (dto.status === BookingStatus.COMPLETED) {
          booking.completedAt = now;
        }
        booking.statusHistory.push({
          status: dto.status,
          at: now,
          actorId: user.id,
          actorRole: isAdmin ? Role.SMART_ADMIN : Role.VENDOR,
          note: dto.note,
        });

        await booking.save({ session });

        if (dto.status === BookingStatus.CONFIRMED) {
          await this.assignmentsService.syncAssignmentStatus(
            bookingId,
            BookingAssignmentStatus.ACCEPTED,
            session,
            dto.note,
          );
        } else if (dto.status === BookingStatus.COMPLETED) {
          await this.assignmentsService.syncAssignmentStatus(
            bookingId,
            BookingAssignmentStatus.COMPLETED,
            session,
            dto.note,
          );
        }

        updated = booking;
      });
    } finally {
      await session.endSession();
    }

    return this.toView(updated.toObject());
  }

  async getVendorBookingDashboardSummary(providerId: string) {
    const todayDate = new Date().toISOString().slice(0, 10);

    const [statusAgg, revenueAgg, todaySchedule, upcomingBookings] = await Promise.all([
      this.bookingModel.aggregate([
        { $match: { providerId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      this.bookingModel.aggregate([
        { $match: { providerId, status: BookingStatus.COMPLETED } },
        {
          $group: {
            _id: '$price.currency',
            totalAmount: { $sum: '$price.totalAmount' },
          },
        },
      ]),
      this.bookingModel
        .find({
          providerId,
          'slot.date': todayDate,
          status: { $ne: BookingStatus.CANCELLED },
        })
        .sort({ 'slot.startAt': 1 })
        .lean(),
      this.bookingModel
        .find({
          providerId,
          status: {
            $in: [
              BookingStatus.REQUESTED,
              BookingStatus.CONFIRMED,
              BookingStatus.PROVIDER_ASSIGNED,
              BookingStatus.IN_PROGRESS,
              BookingStatus.RESCHEDULED,
            ],
          },
        })
        .sort({ 'slot.startAt': 1 })
        .limit(10)
        .lean(),
    ]);

    const countsByStatus: Record<string, number> = {};
    for (const row of statusAgg) {
      countsByStatus[String(row._id)] = Number(row.count);
    }

    const completedRevenue = {
      amount: revenueAgg[0]?.totalAmount ? Number(revenueAgg[0].totalAmount) : 0,
      currency: revenueAgg[0]?._id ? String(revenueAgg[0]._id) : 'INR',
    };

    return {
      providerId,
      countsByStatus,
      completedRevenue,
      todaySchedule: todaySchedule.map((b) => this.toView(b)),
      upcomingBookings: upcomingBookings.map((b) => this.toView(b)),
    };
  }

  private assertCanAccessBooking(
    booking: Pick<ServiceBooking, 'customerId' | 'providerId'>,
    user: AuthUser,
  ): void {
    const isAdmin =
      user.roles.includes(Role.SMART_ADMIN) || user.roles.includes(Role.SUPER_ADMIN);
    if (isAdmin) return;

    const providerKey = user.vendorId ?? user.id;
    if (booking.customerId === user.id || booking.providerId === providerKey) {
      return;
    }
    throw new ForbiddenException('You are not authorized to access this booking');
  }

  private buildListFilter(
    base: Record<string, unknown>,
    query: ListBookingsQueryDto,
  ): Record<string, unknown> {
    const filter: Record<string, unknown> = { ...base };
    if (query.status) {
      filter.status = query.status;
    }
    if (query.from || query.to) {
      filter['slot.date'] = {
        ...(query.from ? { $gte: query.from } : {}),
        ...(query.to ? { $lte: query.to } : {}),
      };
    }
    return filter;
  }

  private async paginateBookings(
    filter: Record<string, unknown>,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<Record<string, unknown>>> {
    const skip = (page - 1) * limit;
    const [rows, total] = await Promise.all([
      this.bookingModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.bookingModel.countDocuments(filter),
    ]);
    return {
      items: rows.map((b) => this.toView(b)),
      page,
      limit,
      total,
    };
  }

  private findByKey(customerId: string, idempotencyKey: string) {
    return this.bookingModel
      .findOne({ customerId, idempotencyKey })
      .lean() as Promise<BookingRecord | null>;
  }

  private resolveIdempotentBooking(existing: BookingRecord, dto: CreateBookingDto) {
    if (
      existing.serviceId !== dto.serviceId ||
      existing.slot.date !== dto.date ||
      existing.slot.slotId !== dto.slotId
    ) {
      throw new ConflictException('Idempotency-Key already used');
    }
    return this.toView(existing);
  }

  private toView(booking: any) {
    const { _id, __v, idempotencyKey, ...data } = booking;
    return {
      id: String(_id),
      ...data,
    };
  }
}
