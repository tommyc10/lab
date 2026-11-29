/* The shape of the debrief, and the pieces the projection shares with it.
 *
 * The debrief looks back over every dispatch raised, says what caused them and when, and
 * finds the patterns that repeat. The projection page (src/pages/projection) takes those same
 * dispatches and patterns and says what the next few weeks should hold. Both read one scope (a
 * system and a lookback), so a pattern found here is the same pattern, with the same
 * evidence, that the projection projects forward.
 *
 * Every number on the page comes from model/debrief.ts. Components never add anything up
 * themselves, so the figures always agree with each other. */

/** How far back the history looks, in completed weeks. */
export type Lookback = 12 | 26 | 52;

/** How far ahead the projection looks, in weeks. Here because the scope bar is shared. */
export type Horizon = 4 | 8;

export type CauseKey = 'install' | 'calibration' | 'overload' | 'hardware' | 'upstream' | 'comms' | 'codes' | 'unknown';

/** What happened to a dispatch: it became a breach, someone worked it, or someone cancelled it. */
export type Outcome = 'breach' | 'worked' | 'cancelled';

export interface Dispatch {
  id: string;
  title: string;
  device: string;
  systemId: string;
  /** ISO timestamp. */
  openedAt: string;
  /** Epoch ms of openedAt, kept for the maths. */
  at: number;
  outcome: Outcome;
  cause: CauseKey;
  /** What fixed it, in a few words. */
  fix: string;
  /** Minutes from opened to resolved. */
  resolveMins: number;
  /** The same device had a dispatch with the same cause in the 3 days before. */
  repeat: boolean;
}

/** When a pattern gets its chance to happen. */
export type Cadence =
  | { kind: 'weekday'; day: number } // 0 = Monday
  | { kind: 'cycle'; everyDays: number; anchor: string }
  | { kind: 'month-end'; daysBefore: number };

/** Something that keeps happening, written as a claim the history can check. */
export interface Pattern {
  id: string;
  title: string;
  systemId: string;
  cause: CauseKey;
  cadence: Cadence;
  /** In words: "Every Wednesday", "Every 91 days". */
  when: string;
  /** How many days after each chance a matching dispatch still counts. */
  windowDays: number;
  /** What to do about it, for the projection. */
  action: string;
}

/* ---------- debrief ---------- */

export interface DebriefScope {
  systemId: string; // or 'all'
  weeks: Lookback;
  cause: CauseKey | null;
}

export interface WeekRow {
  /** Monday, ISO date. */
  start: string;
  breach: number;
  worked: number;
  cancelled: number;
  total: number;
  /** Median minutes to resolve; null in a week with no dispatches. */
  medianMins: number | null;
}

/** A headline figure, with the same figure for the period before and its weekly series. */
export interface Kpi {
  value: number;
  previous: number;
  series: number[];
}

export interface CauseRow {
  key: CauseKey;
  label: string;
  count: number;
  share: number;
  breaches: number;
  medianMins: number;
  /** Count in the period before, for the change. */
  previous: number;
}

export interface PatternEvidence {
  pattern: Pattern;
  /** Chances the pattern had in the lookback. */
  chances: number;
  hits: number;
  confidence: number;
  /** Hit or miss for the most recent chances, oldest first. */
  strip: boolean[];
  /** Of the dispatches that matched, the share that became breaches. */
  breachShare: number;
  /** Dispatches raised each time it happened, on average. */
  dispatchesPerHit: number;
  /** The next chance after today, ISO date. */
  next: string;
}

export interface Debrief {
  scope: DebriefScope;
  from: string;
  to: string;
  weeks: WeekRow[];
  kpis: {
    dispatches: Kpi;
    breaches: Kpi;
    medianMins: Kpi;
    repeatShare: Kpi;
    foundShare: Kpi;
  };
  /** Every cause in the scope's system and lookback, ignoring the cause filter. Biggest first. */
  causes: CauseRow[];
  /** Dispatches by weekday (Monday first) and hour, 7 × 24. */
  heat: number[][];
  heatMax: number;
  /** Newest first. */
  dispatches: Dispatch[];
  patterns: PatternEvidence[];
}
