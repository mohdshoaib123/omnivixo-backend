import { BadRequestException } from '@nestjs/common';
import { BookingStatus } from '../constants/booking-delivery.constants';

const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  [BookingStatus.REQUESTED]: [
    BookingStatus.CONFIRMED,
    BookingStatus.PROVIDER_ASSIGNED,
    BookingStatus.CANCELLED,
  ],
  [BookingStatus.CONFIRMED]: [
    BookingStatus.PROVIDER_ASSIGNED,
    BookingStatus.IN_PROGRESS,
    BookingStatus.RESCHEDULED,
    BookingStatus.CANCELLED,
  ],
  [BookingStatus.PROVIDER_ASSIGNED]: [
    BookingStatus.IN_PROGRESS,
    BookingStatus.RESCHEDULED,
    BookingStatus.CANCELLED,
  ],
  [BookingStatus.RESCHEDULED]: [
    BookingStatus.CONFIRMED,
    BookingStatus.PROVIDER_ASSIGNED,
    BookingStatus.IN_PROGRESS,
    BookingStatus.CANCELLED,
  ],
  [BookingStatus.IN_PROGRESS]: [BookingStatus.COMPLETED, BookingStatus.CANCELLED],
  [BookingStatus.COMPLETED]: [],
  [BookingStatus.CANCELLED]: [],
};

export function assertBookingTransition(current: BookingStatus, next: BookingStatus): void {
  const allowed = BOOKING_TRANSITIONS[current] ?? [];
  if (!allowed.includes(next)) {
    throw new BadRequestException(
      `Invalid booking status transition from "${current}" to "${next}"`,
    );
  }
}
