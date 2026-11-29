/* The shape of the data. Everything the page shows is one of these, formatted. */

export type DirectiveStatus = 'active' | 'inactive' | 'petitioned';
export type DirectiveSource = 'probe-droid' | 'tactical-droid' | 'echo-scanner' | 'officer';
export type Resolution = 'auto-cleared' | 'closed-no-action' | 'duplicate' | 'worked' | 'referred';
export type RecordAction = 'petitioned' | 'sanctioned' | 'denied' | 'enforced' | 'rescinded' | 'flagged' | 'unflagged';

export interface Crew {
  id: string;
  name: string;
  unit: string;
  divisionId: string;
}

/** A family of related systems. Each crew works for one. */
export interface Division {
  id: string;
  name: string;
}

export interface RelatedBreach {
  id: string;
  title: string;
  device: string;
  openedAt: string;
  resolution: Resolution;
  minutesOpen: number;
}

export interface Condition {
  field: string;
  op: string;
  value: string;
}

/** A directive's condition, next to the value this breach actually had. */
export interface MatchedCondition extends Condition {
  actual: string;
}

/** One step in a breach's life, for its timeline. */
export interface BreachEvent {
  at: string;
  actor: string;
  text: string;
}

/** Everything about one breach beyond its row in the list. Loaded when it's opened. */
export interface BreachDetail {
  /** 1 (highest) to 4, as it stood when the breach closed. */
  threat: number;
  /** How many signals were folded into this one breach. */
  signalCount: number;
  handledBy: string;
  closeNote: string;
  matched: MatchedCondition[];
  /** Oldest first. */
  events: BreachEvent[];
}

export interface Evidence {
  summary: string;
  conditions: Condition[];
  window: string;
  weekly: number[];
  medianClear: string;
  recurrence: string;
  referrals: number;
}

export interface RecordEntry {
  at: string;
  actor: string;
  action: RecordAction;
  reason: string;
  override?: boolean;
  /** Sanctioned or enforced for a while: the window it was given. Rescinded before it began:
   *  the window that was cancelled. */
  window?: DirectiveWindow;
}

/** A directive turned on for a while, like a refit: it silences from `start` to `end`
 *  (ISO times), then turns itself off. `status` stays what is true now: inactive until the
 *  window starts, active while it runs. The fleet computer flips it at each end. */
export interface DirectiveWindow {
  start: string;
  end: string;
}

/** Someone saying what this directive matches isn't chatter. A note for whoever reads the directive next,
 *  nothing more: the directive carries on exactly as it is. */
export interface ChatterFlag {
  note: string;
  by: string;
  at: string;
}

export interface Directive {
  id: string;
  name: string;
  status: DirectiveStatus;
  crewId: string;
  confidence: number;
  purity: number;
  breachCount: number;
  source: DirectiveSource;
  sourceDetail: string;
  createdAt: string;
  updatedAt: string;
  evidence: Evidence;
  related: RelatedBreach[];
  record: RecordEntry[];
  window?: DirectiveWindow;
  flag?: ChatterFlag;
}

/** What a person can do to a directive. Which ones are allowed depends on its status (see policy.ts). */
export type DirectiveAction = 'sanction' | 'deny' | 'enforce' | 'rescind';

/** What a directive hides, or would hide, over its evidence window. */
export interface Impact {
  silenced: number;
  referred: number;
  hoursSaved: number;
}
