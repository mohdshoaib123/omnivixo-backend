import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model } from 'mongoose';
import {
  BOOKING_DELIVERY_CONNECTION,
  SlotStatus,
} from '../common/constants/booking-delivery.constants';
import { CatalogClientService } from '../common/services/catalog-client.service';
import { AvailabilityQueryDto } from './dto/availability-query.dto';
import { UpsertAvailabilityDto } from './dto/upsert-availability.dto';
import {
  AvailabilitySlot,
  ProviderAvailability,
  ProviderAvailabilityDocument,
} from './schemas/provider-availability.schema';

@Injectable()
export class AvailabilityService {
  constructor(
    @InjectModel(ProviderAvailability.name, BOOKING_DELIVERY_CONNECTION)
    private readonly availabilityModel: Model<ProviderAvailabilityDocument>,
    private readonly catalogClient: CatalogClientService,
  ) {}

  async getServiceAvailability(serviceId: string, query: AvailabilityQueryDto) {
    const service = await this.catalogClient.getServiceById(serviceId);
    const now = new Date();
    const fromDate = query.from ?? this.formatDate(now);
    const toDate = query.to ?? this.formatDate(new Date(now.getTime() + 6 * 86400000));

    if (fromDate > toDate) {
      throw new BadRequestException('"from" date cannot be after "to" date');
    }

    const docs = await this.availabilityModel
      .find({
        providerId: service.providerId,
        date: { $gte: fromDate, $lte: toDate },
      })
      .sort({ date: 1 })
      .lean();

    const dates = docs.map((doc) => ({
      value: doc.date,
      label: doc.date,
      timezone: query.timezone ?? doc.timezone,
      slots: doc.slots
        .filter(
          (s) =>
            s.status !== SlotStatus.BLOCKED &&
            s.bookedCount < s.capacity &&
            new Date(s.startAt).getTime() > now.getTime(),
        )
        .map((s) => ({
          id: s.slotId,
          label: s.label,
          startAt: s.startAt,
          endAt: s.endAt,
          remainingCapacity: Math.max(0, s.capacity - s.bookedCount),
          status: s.status,
        })),
    }));

    return {
      serviceId: service.id,
      providerId: service.providerId,
      dates,
    };
  }

  async getProviderAvailability(providerId: string, from?: string, to?: string) {
    const filter: Record<string, unknown> = { providerId };
    if (from || to) {
      filter.date = {
        ...(from ? { $gte: from } : {}),
        ...(to ? { $lte: to } : {}),
      };
    }
    return this.availabilityModel.find(filter).sort({ date: 1 }).lean();
  }

  async upsertProviderAvailability(providerId: string, dto: UpsertAvailabilityDto) {
    const existing = await this.availabilityModel.findOne({
      providerId,
      date: dto.date,
    });

    const existingSlotMap = new Map<string, AvailabilitySlot>();
    for (const slot of existing?.slots ?? []) {
      existingSlotMap.set(slot.slotId, slot);
    }

    const mergedSlots: AvailabilitySlot[] = dto.slots.map((incoming) => {
      const startAt = new Date(incoming.startAt);
      const endAt = new Date(incoming.endAt);
      if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()) || endAt <= startAt) {
        throw new BadRequestException(`Invalid time range for slot ${incoming.slotId}`);
      }

      const prev = existingSlotMap.get(incoming.slotId);
      const bookedCount = prev?.bookedCount ?? 0;
      if (incoming.capacity < bookedCount) {
        throw new ConflictException(
          `Slot ${incoming.slotId} already has ${bookedCount} bookings; capacity cannot be lower`,
        );
      }

      const computedStatus =
        incoming.status === SlotStatus.BLOCKED
          ? SlotStatus.BLOCKED
          : bookedCount >= incoming.capacity
            ? SlotStatus.FULL
            : SlotStatus.AVAILABLE;

      return {
        slotId: incoming.slotId,
        label: incoming.label,
        startAt,
        endAt,
        capacity: incoming.capacity,
        bookedCount,
        status: computedStatus,
      };
    });

    return this.availabilityModel.findOneAndUpdate(
      { providerId, date: dto.date },
      {
        $set: {
          timezone: dto.timezone ?? existing?.timezone ?? 'Asia/Kolkata',
          slots: mergedSlots,
        },
      },
      { upsert: true, new: true },
    );
  }

  async reserveSlot(
    providerId: string,
    date: string,
    slotId: string,
    quantity: number,
    session: ClientSession,
  ): Promise<{ slot: AvailabilitySlot; timezone: string }> {
    const availability = await this.availabilityModel
      .findOne({ providerId, date })
      .session(session);

    if (!availability) {
      throw new NotFoundException(`No availability configured for ${date}`);
    }

    const slot = availability.slots.find((s) => s.slotId === slotId);
    if (!slot) {
      throw new NotFoundException(`Slot ${slotId} not found on ${date}`);
    }

    if (slot.status === SlotStatus.BLOCKED) {
      throw new ConflictException(`Slot ${slotId} is blocked`);
    }

    if (new Date(slot.startAt).getTime() <= Date.now()) {
      throw new BadRequestException(`Slot ${slotId} has already started or passed`);
    }

    const remaining = slot.capacity - slot.bookedCount;
    if (remaining < quantity) {
      throw new ConflictException(
        `Slot ${slotId} has only ${Math.max(0, remaining)} capacity remaining`,
      );
    }

    slot.bookedCount += quantity;
    slot.status = slot.bookedCount >= slot.capacity ? SlotStatus.FULL : SlotStatus.AVAILABLE;
    await availability.save({ session });

    return { slot, timezone: availability.timezone };
  }

  async releaseSlot(
    providerId: string,
    date: string,
    slotId: string,
    quantity: number,
    session: ClientSession,
  ): Promise<void> {
    const availability = await this.availabilityModel
      .findOne({ providerId, date })
      .session(session);

    if (!availability) {
      return;
    }

    const slot = availability.slots.find((s) => s.slotId === slotId);
    if (!slot) {
      return;
    }

    slot.bookedCount = Math.max(0, slot.bookedCount - quantity);
    if (slot.status !== SlotStatus.BLOCKED) {
      slot.status = slot.bookedCount >= slot.capacity ? SlotStatus.FULL : SlotStatus.AVAILABLE;
    }
    await availability.save({ session });
  }

  private formatDate(d: Date): string {
    return d.toISOString().slice(0, 10);
  }
}
