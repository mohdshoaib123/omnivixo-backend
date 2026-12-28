export const BOOKING_DELIVERY_CONNECTION = 'booking_delivery';

export enum BookingStatus {
  REQUESTED = 'requested',
  CONFIRMED = 'confirmed',
  PROVIDER_ASSIGNED = 'provider_assigned',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  RESCHEDULED = 'rescheduled',
}

export enum SlotStatus {
  AVAILABLE = 'available',
  FULL = 'full',
  BLOCKED = 'blocked',
}

export enum BookingAssignmentStatus {
  ASSIGNED = 'assigned',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  REASSIGNED = 'reassigned',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}
