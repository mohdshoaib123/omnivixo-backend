import { OpeningHour } from "../../shop/schema/shop.schema.js";
import { getIndiaClock, toMinutes } from "../../shop/utils/shop.open.js";

/**
 * "Available today": the provider still has a working slot today
 * that has not finished yet (India time).
 *
 * This only reads the working hours. Real free time slots (not already
 * booked) come from the Booking service.
 */
export function isAvailableToday(workingHours: OpeningHour[] | undefined, now = new Date()): boolean {
  if (!workingHours?.length) {
    return false;
  }

  const { day, minutes } = getIndiaClock(now);

  return workingHours.some(
    (slot) => slot.day === day && minutes < toMinutes(slot.close),
  );
}