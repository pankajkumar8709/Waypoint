/** Pure helpers shared by the store: ids, simulated-time arithmetic, slot lookups. No React, no Date.now(). */
import { releaseSlotInRoster } from '../engine/scheduler';
import { Counsellor, StudentCase, TimeSlot, UrgencyTier } from '../types/waypoint';

const SESSION = Date.now().toString(36); // evaluated once per page load; keeps ids unique across reloads
let counter = 0;

/** Monotonic id: prefix + simulated time + per-session counter. Never collides within or across sessions. */
export function makeId(prefix: string, now: string): string {
  counter += 1;
  return `${prefix}-${now.replace(/\D/g, '').slice(0, 12)}-${SESSION}${counter.toString(36)}`;
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Local ISO without zone, same shape as BASE_SIMULATION_ISO. */
export function toLocalIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}:${pad(d.getSeconds())}`;
}

export function shiftDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return toLocalIso(d);
}

export function shiftHours(iso: string, hours: number): string {
  const d = new Date(iso);
  d.setTime(d.getTime() + hours * 3600000);
  return toLocalIso(d);
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Friendly short date for messages, e.g. 'Wed 16 Dec'. Falls back to the input if it is not a date. */
export function friendlyDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function ms(iso: string): number {
  return new Date(iso).getTime();
}

export function firstName(c: Pick<StudentCase, 'name'>): string {
  return c.name.split(' ')[0];
}

export function findSlot(
  counsellors: Counsellor[],
  slotId: string
): { slot: TimeSlot; counsellor: Counsellor } | null {
  for (const c of counsellors) {
    const s = c.slots.find((sl) => sl.id === slotId);
    if (s) return { slot: s, counsellor: c };
  }
  return null;
}

/** A free slot can be taken by a normal student; emergency reserves only by severe/safety urgency. */
export function isSlotBookableFor(slot: TimeSlot, urgency: UrgencyTier): boolean {
  if (slot.status === 'available') return true;
  if (slot.status === 'reserved_emergency') return urgency === 'severe' || urgency === 'safety';
  return false;
}

/** Releases a slot only if this student actually holds it (prevents freeing someone else's booking). */
export function releaseIfOwned(
  counsellors: Counsellor[],
  slotId: string | undefined | null,
  studentId: string
): Counsellor[] {
  if (!slotId) return counsellors;
  const found = findSlot(counsellors, slotId);
  if (!found || found.slot.status !== 'booked' || found.slot.bookedStudentId !== studentId) {
    return counsellors;
  }
  return releaseSlotInRoster(counsellors, slotId);
}

export function dayLabelForAdvance(days: number): string {
  if (days === 1) return '+1 day';
  if (days === 7) return '+1 week';
  return `+${days} days`;
}
