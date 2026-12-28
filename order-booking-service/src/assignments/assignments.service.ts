import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ClientSession, Connection, Model } from 'mongoose';
import {
  ServiceBooking,
  ServiceBookingDocument,
} from '../bookings/schemas/service-booking.schema';
import {
  BOOKING_DELIVERY_CONNECTION,
  BookingAssignmentStatus,
  BookingStatus,
} from '../common/constants/booking-delivery.constants';
import { Role } from '../common/constants/roles.enum';
import { AuthUser } from '../common/interfaces/auth-user.interface';
import { PaginatedResult } from '../common/interfaces/money.interface';
import { assertBookingTransition } from '../common/utils/state-machine.util';
import { AssignProviderDto } from './dto/assign-provider.dto';
import { ListAssignmentsQueryDto } from './dto/list-assignments-query.dto';
import { AssignmentDecision, RespondAssignmentDto } from './dto/respond-assignment.dto';
import {
  BookingAssignment,
  BookingAssignmentDocument,
} from './schemas/booking-assignment.schema';

@Injectable()
export class AssignmentsService {
  constructor(
    @InjectConnection(BOOKING_DELIVERY_CONNECTION)
    private readonly connection: Connection,
    @InjectModel(BookingAssignment.name, BOOKING_DELIVERY_CONNECTION)
    private readonly bookingAssignmentModel: Model<BookingAssignmentDocument>,
    @InjectModel(ServiceBooking.name, BOOKING_DELIVERY_CONNECTION)
    private readonly bookingModel: Model<ServiceBookingDocument>,
  ) {}

  async assignProviderToBooking(
    bookingId: string,
    providerId: string,
    assignedBy: string,
    session: ClientSession,
    notes?: string,
  ): Promise<BookingAssignmentDocument> {
    return this.bookingAssignmentModel.findOneAndUpdate(
      { bookingId },
      {
        $set: {
          providerId,
          assignedBy,
          status: BookingAssignmentStatus.ASSIGNED,
          assignedAt: new Date(),
          notes,
        },
      },
      { upsert: true, new: true, session },
    );
  }

  async syncAssignmentStatus(
    bookingId: string,
    status: BookingAssignmentStatus,
    session: ClientSession,
    note?: string,
  ): Promise<void> {
    const update: Record<string, unknown> = { status };
    if (status === BookingAssignmentStatus.ACCEPTED) {
      update.acceptedAt = new Date();
      update.rejectedAt = undefined;
    } else if (status === BookingAssignmentStatus.ASSIGNED) {
      update.assignedAt = new Date();
      update.acceptedAt = undefined;
      update.rejectedAt = undefined;
    }
    if (note) {
      update.notes = note;
    }

    await this.bookingAssignmentModel.updateOne(
      { bookingId },
      { $set: update },
      { session },
    );
  }

  async assignOrReassignProvider(dto: AssignProviderDto, actor: AuthUser) {
    const session = await this.connection.startSession();
    let saved!: BookingAssignmentDocument;

    try {
      await session.withTransaction(async () => {
        const booking = await this.bookingModel
          .findById(dto.bookingId)
          .session(session);
        if (!booking) {
          throw new NotFoundException(`Booking ${dto.bookingId} not found`);
        }

        if (booking.status !== BookingStatus.PROVIDER_ASSIGNED) {
          assertBookingTransition(booking.status, BookingStatus.PROVIDER_ASSIGNED);
        }

        const existingAssignment = await this.bookingAssignmentModel
          .findOne({ bookingId: dto.bookingId })
          .session(session);

        const now = new Date();
        const isReassignment =
          Boolean(existingAssignment) && existingAssignment!.providerId !== dto.providerId;

        booking.providerId = dto.providerId;
        booking.status = BookingStatus.PROVIDER_ASSIGNED;
        booking.statusHistory.push({
          status: BookingStatus.PROVIDER_ASSIGNED,
          at: now,
          actorId: actor.id,
          actorRole: actor.roles[0] ?? Role.SMART_ADMIN,
          note: dto.notes ?? `Assigned to provider ${dto.providerId}`,
        });
        await booking.save({ session });

        saved = await this.bookingAssignmentModel.findOneAndUpdate(
          { bookingId: dto.bookingId },
          {
            $set: {
              providerId: dto.providerId,
              assignedBy: actor.id,
              status: isReassignment
                ? BookingAssignmentStatus.REASSIGNED
                : BookingAssignmentStatus.ASSIGNED,
              assignedAt: now,
              acceptedAt: undefined,
              rejectedAt: undefined,
              notes: dto.notes,
            },
          },
          { upsert: true, new: true, session },
        );
      });
    } finally {
      await session.endSession();
    }

    return this.toView(saved.toObject());
  }

  async respondToAssignment(
    bookingId: string,
    user: AuthUser,
    dto: RespondAssignmentDto,
  ) {
    const session = await this.connection.startSession();
    let updated!: BookingAssignmentDocument;

    try {
      await session.withTransaction(async () => {
        const assignment = await this.bookingAssignmentModel
          .findOne({ bookingId })
          .session(session);
        if (!assignment) {
          throw new NotFoundException(`Assignment for booking ${bookingId} not found`);
        }

        this.assertCanAccessAssignment(assignment, user);

        const booking = await this.bookingModel.findById(bookingId).session(session);
        if (!booking) {
          throw new NotFoundException(`Booking ${bookingId} not found`);
        }

        const now = new Date();
        if (dto.decision === AssignmentDecision.ACCEPT) {
          if (
            booking.status === BookingStatus.REQUESTED ||
            booking.status === BookingStatus.PROVIDER_ASSIGNED ||
            booking.status === BookingStatus.RESCHEDULED
          ) {
            assertBookingTransition(booking.status, BookingStatus.CONFIRMED);
            booking.status = BookingStatus.CONFIRMED;
            booking.statusHistory.push({
              status: BookingStatus.CONFIRMED,
              at: now,
              actorId: user.id,
              actorRole: user.roles[0] ?? Role.VENDOR,
              note: dto.notes ?? 'Provider accepted assignment',
            });
            await booking.save({ session });
          } else {
            throw new BadRequestException(
              `Cannot accept assignment when booking is in "${booking.status}" state`,
            );
          }

          assignment.status = BookingAssignmentStatus.ACCEPTED;
          assignment.acceptedAt = now;
          assignment.rejectedAt = undefined;
          if (dto.notes) assignment.notes = dto.notes;
        } else {
          assignment.status = BookingAssignmentStatus.REJECTED;
          assignment.rejectedAt = now;
          if (dto.notes) assignment.notes = dto.notes;
        }

        await assignment.save({ session });
        updated = assignment;
      });
    } finally {
      await session.endSession();
    }

    return this.toView(updated.toObject());
  }

  async listAssignments(
    user: AuthUser,
    query: ListAssignmentsQueryDto,
  ): Promise<PaginatedResult<Record<string, unknown>>> {
    const isAdmin =
      user.roles.includes(Role.SMART_ADMIN) || user.roles.includes(Role.SUPER_ADMIN);
    const providerKey = user.vendorId ?? user.id;

    const filter: Record<string, unknown> = {};
    if (isAdmin) {
      if (query.providerId) filter.providerId = query.providerId;
    } else {
      filter.providerId = providerKey;
    }

    if (query.status) {
      filter.status = query.status;
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const [rows, total] = await Promise.all([
      this.bookingAssignmentModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.bookingAssignmentModel.countDocuments(filter),
    ]);

    return {
      items: rows.map((row) => this.toView(row)),
      page,
      limit,
      total,
    };
  }

  async getAssignmentByBookingId(bookingId: string, user: AuthUser) {
    const assignment = await this.bookingAssignmentModel.findOne({ bookingId }).lean();
    if (!assignment) {
      throw new NotFoundException(`Assignment for booking ${bookingId} not found`);
    }
    this.assertCanAccessAssignment(assignment, user);
    return this.toView(assignment);
  }

  private assertCanAccessAssignment(
    assignment: Pick<BookingAssignment, 'providerId'>,
    user: AuthUser,
  ): void {
    const isAdmin =
      user.roles.includes(Role.SMART_ADMIN) || user.roles.includes(Role.SUPER_ADMIN);
    if (isAdmin) return;

    const providerKey = user.vendorId ?? user.id;
    if (assignment.providerId === providerKey) return;

    throw new ForbiddenException('You are not authorized to access this assignment');
  }

  private toView(assignment: any) {
    const { _id, __v, ...data } = assignment;
    return {
      id: String(_id),
      ...data,
    };
  }
}
