/* The shape of the data. A signal is what a sensor sends; what becomes of it depends on
 * the directives as they stand right now, so that part is worked out, never stored (see stream.ts). */

import type { Directive } from '../../directives/model/types';

export type Severity = 'info' | 'warning' | 'critical';

/** What became of a signal.
 *    hailed   it opened a breach, and an officer was hailed
 *    folded  it joined a breach that was already open
 *    hidden  an active directive silenced it; nobody saw it */
export type Outcome = 'hailed' | 'folded' | 'hidden';

/** One signal, as it arrives from a sensor. */
export interface Signal {
  id: string;
  /** When it arrived, in milliseconds. */
  at: number;
  title: string;
  device: string;
  source: string;
  severity: Severity;
  crewId: string;
  /** The directive whose conditions this signal fits, whatever that directive's status is. */
  directiveId?: string;
  /** What happens to it when no active directive hides it. */
  fallback: 'hailed' | 'folded';
  /** The breach it opened, or was folded into. */
  breachId: string;
}

/** A signal, plus what the directives made of it. */
export interface StreamSignal extends Signal {
  outcome: Outcome;
  /** The directive it fits, if any. Active means it was hidden by this directive. */
  directive?: Directive;
  /** A petitioned directive fits it: sanctioning that directive would hide signals like this one. */
  wouldHide: boolean;
}

/** The counts for a stretch of the stream. */
export interface Tally {
  total: number;
  hailed: number;
  folded: number;
  hidden: number;
  /** Not hidden today, but a petitioned directive would hide them. */
  wouldHide: number;
  /** …and of those, how many opened a breach: pages that would stop arriving. */
  wouldHideHailed: number;
}

/** One directive's part in the stream. */
export interface DirectiveAtWork {
  directive: Directive;
  /** Signals in the window that fit this directive. */
  count: number;
  /** Of those, how many opened a breach (only matters while the directive isn't active). */
  hailed: number;
}

export type FeedFilter = 'all' | Outcome;
