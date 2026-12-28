import { BadRequestException } from '@nestjs/common';
import { BookingStatus } from '../constants/booking-delivery.constants';
import { assertBookingTransition } from './state-machine.util';

describe('Booking State Machine', () => {
  it('allows valid booking lifecycle transitions', () => {
    expect(() =>
      assertBookingTransition(BookingStatus.REQUESTED, BookingStatus.CONFIRMED),
    ).not.toThrow();
    expect(() =>
      assertBookingTransition(BookingStatus.REQUESTED, BookingStatus.PROVIDER_ASSIGNED),
    ).not.toThrow();
    expect(() =>
      assertBookingTransition(BookingStatus.PROVIDER_ASSIGNED, BookingStatus.IN_PROGRESS),
    ).not.toThrow();
    expect(() =>
      assertBookingTransition(BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED),
    ).not.toThrow();
    expect(() =>
      assertBookingTransition(BookingStatus.CONFIRMED, BookingStatus.RESCHEDULED),
    ).not.toThrow();
  });

  it('rejects transitions out of terminal booking states or invalid jumps', () => {
    expect(() =>
      assertBookingTransition(BookingStatus.COMPLETED, BookingStatus.CANCELLED),
    ).toThrow(BadRequestException);
    expect(() =>
      assertBookingTransition(BookingStatus.CANCELLED, BookingStatus.CONFIRMED),
    ).toThrow(BadRequestException);
    expect(() =>
      assertBookingTransition(BookingStatus.REQUESTED, BookingStatus.COMPLETED),
    ).toThrow(BadRequestException);
  });
});
