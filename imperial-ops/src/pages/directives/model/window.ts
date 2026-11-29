/* Turning a directive on for a while, the way a refit runs: for the next few hours, for the
 * weekend, or between two times someone picks. Plain functions; the form's state lives in
 * useDecision and the sentence it makes in the Composer. Times show in the viewer's own zone. */

import type { Directive, DirectiveWindow } from './types';

const HOUR = 3_600_000;

/** The longest a window may run. Longer than that, and the directive should simply stay on. */
export const MAX_DAYS = 14;

/** How long a directive turned on now stays on. `ongoing` is an ordinary enforcement, with no end. */
export type Span = 'ongoing' | '6h' | '24h' | '72h' | 'weekend' | 'custom';

export const SPANS: { value: Span; label: string }[] = [
  { value: 'ongoing', label: 'Ongoing' },
  { value: '6h', label: '6h' },
  { value: '24h', label: '24h' },
  { value: '72h', label: '72h' },
  { value: 'weekend', label: 'Weekend' },
  { value: 'custom', label: 'Custom' },
];

const SPAN_HOURS: Partial<Record<Span, number>> = { '6h': 6, '24h': 24, '72h': 72 };

/** Two times typed into the form's fields, as `datetime-local` values in the viewer's zone. */
export interface Picked {
  start: string;
  end: string;
}

/** The weekend as a watch keeps it: Friday 18:00 to Monday 08:00. Inside it already, from now. */
export function weekendFrom(now: Date): DirectiveWindow {
  const end = new Date(now);
  end.setDate(end.getDate() + ((1 - end.getDay() + 7) % 7));
  end.setHours(8, 0, 0, 0);
  if (end <= now) end.setDate(end.getDate() + 7);
  const start = new Date(end);
  start.setDate(start.getDate() - 3);
  start.setHours(18, 0, 0, 0);
  return { start: (start < now ? now : start).toISOString(), end: end.toISOString() };
}

/** The window a choice makes, or null when the directive stays on until someone turns it off. */
export function windowOf(span: Span, picked: Picked, now: Date): DirectiveWindow | null {
  if (span === 'ongoing') return null;
  if (span === 'weekend') return weekendFrom(now);
  // A time half typed, or cleared, has no ISO form yet: '' stands for it, and windowError refuses it.
  if (span === 'custom') return { start: isoOrBlank(picked.start), end: isoOrBlank(picked.end) };
  return { start: now.toISOString(), end: new Date(now.getTime() + SPAN_HOURS[span]! * HOUR).toISOString() };
}

const isoOrBlank = (field: string) => {
  const d = new Date(field);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
};

/** What the custom fields start on: from now, for a day. Moving the start later schedules it. */
export function pickedFrom(now: Date): Picked {
  return { start: toField(now), end: toField(new Date(now.getTime() + 24 * HOUR)) };
}

/** A time as a `datetime-local` field holds it: "2026-09-28T15:00", in the viewer's zone. */
export function toField(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** What's wrong with a window, in a sentence that says what to do, or nothing. */
export function windowError(w: DirectiveWindow, now: Date): string | undefined {
  const [start, end] = [new Date(w.start).getTime(), new Date(w.end).getTime()];
  if (!w.start || !w.end || Number.isNaN(start) || Number.isNaN(end)) return 'Pick a start and an end.';
  if (end <= start) return 'The end has to come after the start.';
  if (start < now.getTime() - 60_000) return 'That start has passed. Pick a time from now on.';
  if (end - start < HOUR) return 'Make it at least an hour.';
  if (end - start > MAX_DAYS * 24 * HOUR) return `Up to ${MAX_DAYS} days. For longer, choose Ongoing.`;
}

/** Whether a window waits to start, or is running now. A window that has ended is gone: the
 *  fleet computer turned the directive off and the ship’s log keeps it. */
export type WindowPhase = 'upcoming' | 'running';

export const phaseOf = (directive: Directive): WindowPhase | null => (directive.window ? (directive.status === 'active' ? 'running' : 'upcoming') : null);

export const isUpcoming = (directive: Directive) => phaseOf(directive) === 'upcoming';

/** Starts later than `at`: given a window, the directive waits for it rather than turning on. */
export const startsLater = (w: DirectiveWindow, at: Date | string) => !!w.start && new Date(w.start).getTime() > new Date(at).getTime() + 60_000;

/* ---------- saying it ---------- */

const day = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
const hour = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** "15:20" today, or "Fri 2 Oct, 18:00". */
export function when(iso: string, now: Date) {
  const d = new Date(iso);
  return day(d) === day(now) ? hour(d) : `${day(d)}, ${hour(d)}`;
}

/** 90 minutes → "1h 30m", 74 hours → "3d 2h". */
export function howLong(ms: number) {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return minutes % 60 ? `${hours}h ${minutes % 60}m` : `${hours}h`;
  return hours % 24 ? `${Math.floor(hours / 24)}d ${hours % 24}h` : `${Math.floor(hours / 24)}d`;
}

/** How long a window runs, in the words it was chosen in: whole hours up to 72 stay hours ("72h"). */
export function lengthOf(w: DirectiveWindow) {
  const ms = new Date(w.end).getTime() - new Date(w.start).getTime();
  return ms % HOUR === 0 && ms <= 72 * HOUR ? `${ms / HOUR}h` : howLong(ms);
}

/** "Fri 2 Oct, 18:00 to Mon 5 Oct, 08:00", or "Tue 29 Sept, 09:00 to 17:00" within one day. */
export function rangeOf(w: DirectiveWindow, now: Date) {
  const sameDay = day(new Date(w.start)) === day(new Date(w.end));
  return `${when(w.start, now)} to ${sameDay && day(new Date(w.start)) !== day(now) ? hour(new Date(w.end)) : when(w.end, now)}`;
}

/** The one thing a row says about a directive's window: "2d 4h left", or "in 4d". */
export function countdown(directive: Directive, now: Date) {
  const phase = phaseOf(directive);
  if (!phase) return null;
  const at = new Date(phase === 'running' ? directive.window!.end : directive.window!.start).getTime();
  return phase === 'running' ? `${howLong(at - now.getTime())} left` : `in ${howLong(at - now.getTime())}`;
}
