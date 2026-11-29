/* The shape of the data. A breach travels a fixed line of checkpoints. At each one it is
 * either let through or stopped, and where it stopped is what became of it. Like a directive's
 * status on the other pages, that isn't stored: it's worked out from the directives as they
 * stand (see data/mockData.ts), so sanctioning a directive changes this page too. */

import type { MatchedCondition, RelatedBreach, Directive } from '../../directives/model/types';

/** The checkpoints, in the order every breach meets them. */
export type StationId = 'raised' | 'refits' | 'directives' | 'duplicates' | 'enrichment' | 'delivered';

/** Where a breach's journey ended.
 *    held        inside a refit: expected, so held back
 *    silenced  an active directive fitted it: hidden
 *    folded      the same fault as a breach already open: added to that one
 *    chatter       it got through every check, then cleared on its own before anyone triaged it
 *    enriching   not chatter: with the Imperial Ops crew now, being enriched
 *    delivered   enriched, and handed to the crew that owns it */
export type End = 'held' | 'silenced' | 'folded' | 'chatter' | 'enriching' | 'delivered';

export interface Station {
  id: StationId;
  /** passed: went through. stopped: the journey ended here. current: it's here now.
   *  unreached: it never got this far. */
  state: 'passed' | 'stopped' | 'current' | 'unreached';
  /** When it got here, in milliseconds. Missing if it never did. */
  at?: number;
  /** What this checkpoint made of it, in a few words. */
  verdict: string;
}

/** One field of the dispatch, as it was raised and as the crew left it. */
export interface EnrichedField {
  label: string;
  before: string;
  /** Missing while the crew hasn't got to it yet. */
  after?: string;
}

export interface Enrichment {
  by: string;
  sentAt: number;
  /** Missing while it's still with the crew. */
  doneAt?: number;
  fields: EnrichedField[];
}

/** One step of what happened after delivery. */
export interface Step {
  at: number;
  actor: string;
  text: string;
}

/** A breach and its whole journey. */
export interface Lifecycle {
  breach: RelatedBreach;
  crewId: string;
  end: End;
  /** Somebody had to work it, or it was referred: it was a real breach, not chatter. */
  real: boolean;
  /** The verdict, as one sentence. */
  summary: string;
  stations: Station[];
  /** The directive whose conditions it fits, whatever that directive's status. */
  directive?: Directive;
  matched: MatchedCondition[];
  /** The refit it was raised inside, if it was held. */
  refit?: { id: string; name: string };
  /** The breach it was folded into. */
  foldedInto?: string;
  enrichment?: Enrichment;
  /** After delivery: answered, worked, resolved. */
  steps: Step[];
  signalCount: number;
  /** The threat it was raised at, and the one it ended at. */
  raisedAt: number;
  threat: number;
}

export type EndFilter = 'all' | 'silenced' | 'enriched' | 'other';
