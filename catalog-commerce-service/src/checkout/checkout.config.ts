/**
 * Checkout settings in ONE place.
 *
 * PLACEHOLDERS: these numbers are examples (the delivery fee is the one in
 * your spec's sample quote). Put your real rules here, or load them from
 * the admin "platform settings" later. Your frontend has the same idea in
 * src/config/shipping.js.
 */

export const CURRENCY = 'INR';

// How long a customer can keep the quote (and the held stock)
export const CHECKOUT_TTL_MINUTES = 15;

// After a quote expires we wait this long before giving the stock back,
// so an order that is being placed at that very moment can still finish.
export const CHECKOUT_EXPIRY_GRACE_SECONDS = 120;

// Amounts are in minor units (paise)
export const DELIVERY_FEE = 4900; // INR 49
export const FREE_DELIVERY_ABOVE = 49900; // free delivery from INR 499 (after discount)