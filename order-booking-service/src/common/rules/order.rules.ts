/**
 * All order rules in ONE file, so Orders and PostPurchase always agree.
 * Change a rule here and it changes everywhere.
 */

/* ---------------- Statuses ---------------- */

// placed -> confirmed -> packed -> shipped -> out_for_delivery -> delivered
// (cancelled is a dead end)
export const ORDER_STATUSES = [
  'placed',
  'confirmed',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// Payment has its OWN status. "Paid" in the admin UI means "captured".
export const PAYMENT_STATUSES = [
  'pending',
  'requires_action',
  'authorized',
  'captured',
  'failed',
  'cancelled',
  'partially_refunded',
  'refunded',
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ['cod', 'online'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const IN_PROGRESS_STATUSES: OrderStatus[] = [
  'placed',
  'confirmed',
  'packed',
  'shipped',
  'out_for_delivery',
];

/* ---------------- Rules ---------------- */

// A customer can cancel until the parcel is packed. From "shipped" it is too late.
export const CANCELLABLE_STATUSES: OrderStatus[] = ['placed', 'confirmed', 'packed'];

// PLACEHOLDER NUMBERS: put the values your business uses (your frontend
// has them in src/config/orders.js).
export const RETURN_WINDOW_DAYS = 7;
export const DELIVERY_ESTIMATE_DAYS = { min: 2, max: 5 };

export function canCancelOrder(order: { status: string }): boolean {
  return (CANCELLABLE_STATUSES as string[]).includes(order.status);
}

/** When did the parcel arrive? deliveredAt, or the time of the "delivered" history entry. */
export function deliveredAtOf(order: {
  deliveredAt?: Date;
  statusHistory?: { status: string; at: Date }[];
}): Date | null {
  if (order.deliveredAt) {
    return order.deliveredAt;
  }
  const entry = order.statusHistory?.find((item) => item.status === 'delivered');
  return entry ? entry.at : null;
}

/** Delivered AND still inside the return window. */
export function canReturnOrder(
  order: {
    status: string;
    deliveredAt?: Date;
    statusHistory?: { status: string; at: Date }[];
  },
  now = new Date(),
): boolean {
  if (order.status !== 'delivered') {
    return false;
  }
  const deliveredAt = deliveredAtOf(order);
  if (!deliveredAt) {
    return false;
  }
  const lastDay = new Date(deliveredAt).getTime() + RETURN_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  return now.getTime() <= lastDay;
}