import { OpeningHour } from "../schema/shop.schema.js";


 
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
 
// "09:30" -> 570 (minutes since midnight)
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}
 
/**
 * Current day and time in India (IST).
 * day: 0 = Sunday ... 6 = Saturday, minutes: minutes since midnight.
 */
export function getIndiaClock(now = new Date()): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
 
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
 
  return {
    day: DAYS.indexOf(get('weekday')),
    minutes: (Number(get('hour')) % 24) * 60 + Number(get('minute')),
  };
}
 
/**
 * Is the shop open right now (India time)?
 *
 * We calculate this when the shop is read, so it is always correct
 * and we never store an "isOpen" flag that can become old.
 *
 * Limitation: a slot that goes past midnight (22:00 - 02:00) is not supported.
 * Add two slots instead (22:00-23:59 today and 00:00-02:00 next day).
 */
export function isOpenNow(openingHours: OpeningHour[] | undefined, now = new Date()): boolean {
  if (!openingHours?.length) {
    return false;
  }
 
  const { day, minutes } = getIndiaClock(now);
 
  return openingHours.some(
    (slot) =>
      slot.day === day &&
      minutes >= toMinutes(slot.open) &&
      minutes < toMinutes(slot.close),
  );
}