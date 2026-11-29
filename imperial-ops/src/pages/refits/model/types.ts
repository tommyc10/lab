/* The shape of the data. A refit is a stretch of planned work on something:
 * while it's in place, signals from the things it covers are held back, because the work
 * is expected to set them off. */

/** Where a refit is in its life. It's worked out from its times, never stored (see refits.ts).
 *    active       in place now, inside its planned time
 *    overrunning  in place now, past its planned end and still not closed
 *    upcoming     sanctioned, not started
 *    ended        closed */
export type RefitStatus = 'active' | 'overrunning' | 'upcoming' | 'ended';

export interface Refit {
  /** Unique to this one run. A refit that repeats has the same `id` each time. */
  key: string;
  /** The change dispatch, e.g. RFT-2398. */
  id: string;
  name: string;
  crewId: string;
  reason: string;
  /** "One-off", or how often it repeats. Missing when the source doesn't say. */
  schedule?: string;
  /** Which devices it covers, written the way a directive's condition is. */
  devices: string;
  raisedBy?: string;
  sanctionedBy?: string;
  /** Milliseconds. */
  start: number;
  plannedEnd: number;
  /** When it was closed. Missing while it's still in place, or hasn't started. */
  closedAt?: number;
  /** Signals held back in each half hour since it started. Empty until it starts.
   *  Missing altogether when nobody is counting: then the page says nothing about it. */
  held?: number[];
  /** For a refit that hasn't started: how many signals its last run held back. */
  lastRunHeld?: number;
}

export type ListFilter = 'all' | 'now' | 'upcoming' | 'ended';

/** Which made-up estate the prototype shows: a tidy one, or one shaped like a real feed. */
export type Sample = 'tidy' | 'busy';

/** How much time the schedule shows, in hours. */
export type Range = 24 | 72 | 168;

/* ---------- refit plans ---------- */

/** How quiet a refit plan keeps the dispatches it covers. Never hidden: every dispatch is
 *  still filed and can be found, and a P1 always pages.
 *    mark   into the queue at its own threat level, marked as expected. Nobody is hailed.
 *    lower  into the queue one threat level lower, marked. Nobody is hailed.
 *    hold   kept beside the plan while the work runs. Nobody is hailed. Whatever is still
 *           open when the hold ends (and its settle time has passed) goes to the queue. */
export type Soft = 'mark' | 'lower' | 'hold';

/** One stretch of a plan, at one level. */
export interface Stretch {
  /** Milliseconds. */
  from: number;
  to: number;
  soft: Soft;
}

/** A plan on one run of a refit: what it covers, how quiet, and until when. A refit
 *  on its own holds nothing back; the plan is what softens the dispatches filed against it. */
export interface RefitPlan {
  /** e.g. MNT-0412 */
  id: string;
  /** The run of the refit it's on (Refit.key). */
  refitKey: string;
  /** What it covers, written the way a window's devices are: `superlaser-*`. */
  devices: string[];
  /** In order. Usually the work itself, then a half-hour tail at `mark` when it fades out. */
  stretches: Stretch[];
  /** How long a held dispatch gets, once the hold ends, to clear on its own. Milliseconds. */
  settle: number;
  by: string;
  reason: string;
  /** Dispatches someone sent to the queue early, and when. */
  sent: Record<string, number>;
}

/** A dispatch filed against something a refit covers. */
export interface PlanDispatch {
  /** e.g. BRC-41288 */
  id: string;
  refitKey: string;
  title: string;
  device: string;
  filedAt: number;
  /** When it cleared on its own. Missing when somebody had to work it. */
  clearedAt?: number;
  threat: 1 | 2 | 3 | 4;
}
