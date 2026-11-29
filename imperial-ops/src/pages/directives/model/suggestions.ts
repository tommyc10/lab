/* Overnight suggestions: patterns the fleet computer found in a night's breaches that no directive
 * covers yet. A suggestion is not a directive. A person either petitions it, which makes it one
 * (waiting for sanction like any other), or dismisses it. If neither happens within three
 * refreshes it leaves the block for the Unseen tab, still a suggestion, so the block only
 * ever holds recent finds and the petitioned directives are only ones a person put forward.
 *
 * Its life, counted in successful refreshes from the one that found it:
 *   1  it appears under the night that found it
 *   2  it stays under that night. Seeing the pattern again updates its evidence, not its age
 *   3  its night says it moves at the next refresh
 *   4  it moves to Unseen, where it waits until someone petitions or dismisses it
 * A failed run ages nothing, and running the same night twice counts once.
 *
 * Nights are UTC, 22:00 to 06:00, and every date here is written in UTC so a night keeps its
 * name in every time zone. Plain functions with no React in them, like policy.ts. */

import type { Condition, Resolution, Directive, DirectiveSource } from './types';

/** How many refreshes a suggestion stays in the overnight block, counted from the one that found it. */
export const REFRESH_WINDOW = 3;

/** Out of the block with no decision: it waits in the Unseen tab. */
export const isUnseen = (s: { daysAgo: number }) => s.daysAgo >= REFRESH_WINDOW;

/** One run of the nightly refresh. Only a run that succeeds counts. */
export interface RefreshRun {
  at: string;
  ok: boolean;
  /** Why it failed. */
  note?: string;
}

/** An ISO date → "26 Sept", in UTC: the night's own date wherever the reader is. */
export const nightDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** An ISO date → "06:41", in UTC, the clock the nights are counted in. */
export const nightTime = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

/** One breach from its night that sits near a pattern: matched by it, or a near miss. */
export interface NightBreach {
  id: string;
  /** Minutes after 22:00, when the night starts. */
  minute: number;
  device: string;
  title: string;
  resolution: Resolution;
  minutesOpen: number;
  /** The suggestion's conditions (by index) this breach does not meet. */
  fails: number[];
  /** Its value for the condition that carries the threshold. */
  metric: number;
}

/** The one condition with a number in it that a person can tighten. Always a "less than". */
export interface Threshold {
  /** Which condition it is. */
  index: number;
  unit: string;
  suggested: number;
  /** A tighter value that leaves every real breach visible, where one exists. */
  safe?: number;
}

export interface Suggestion {
  id: string;
  /** The directive it becomes if petitioned. */
  directiveId: string;
  name: string;
  crewId: string;
  source: DirectiveSource;
  sourceDetail: string;
  confidence: number;
  /** How many of the last seven nights the pattern appeared on. */
  nights: number;
  /** How many refreshes ago it was first found: 0 is this morning's. Seeing it again doesn't reset this. */
  daysAgo: number;
  /** How many refreshes ago it was last seen. Below `daysAgo` when a later night saw it again. */
  lastSeen: number;
  /** The refresh that found it. */
  foundAt: string;
  /** The 22:00 its breaches are counted from. */
  nightStart: string;
  summary: string;
  /** The threshold condition's value is filled in from `threshold`. */
  conditions: Condition[];
  threshold: Threshold;
  medianClear: string;
  recurrence: string;
  /** Every breach near the pattern. */
  pool: NightBreach[];
}

/** What a suggestion catches at a given threshold. */
export interface SuggestionMatch {
  matched: NightBreach[];
  /** The matched breaches a person had to work: the ones a directive must not hide. */
  real: NightBreach[];
  chatter: number;
  first: number;
  last: number;
}

export const isReal = (resolution: Resolution) => resolution === 'worked' || resolution === 'referred';

/** 22:00 is minute 0. */
export function nightClock(minute: number) {
  const t = (22 * 60 + Math.round(minute)) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

export const thresholdLabel = (s: Suggestion, value: number) => `${value}${s.threshold.unit}`;

/** The conditions as they read at this threshold. */
export const conditionsAt = (s: Suggestion, threshold: number): Condition[] =>
  s.conditions.map((c, i) => (i === s.threshold.index ? { ...c, value: thresholdLabel(s, threshold) } : c));

export function matchSuggestion(s: Suggestion, threshold: number): SuggestionMatch {
  const matched = s.pool.filter((i) => i.fails.length === 0 && i.metric < threshold);
  const real = matched.filter((i) => isReal(i.resolution));
  return {
    matched,
    real,
    chatter: matched.length - real.length,
    first: matched[0]?.minute ?? 0,
    last: matched[matched.length - 1]?.minute ?? 0,
  };
}

/** Whether tightening would help: it hides a real breach and a safer threshold exists. */
export const canTighten = (s: Suggestion, match: SuggestionMatch, threshold: number) =>
  match.real.length > 0 && s.threshold.safe !== undefined && threshold > s.threshold.safe;

/** Its night, as a sentence says it. */
export const nightWords = (s: Suggestion) => (s.daysAgo === 0 ? 'last night' : `on the night of ${nightDate(s.nightStart)}`);

/** Successful refreshes left before it moves to Unseen: 3, 2, then 1. */
export const refreshesLeft = (s: Suggestion) => REFRESH_WINDOW - s.daysAgo;

/** When it moves to Unseen if nobody decides, as a sentence says it. The date assumes every
 * refresh between now and then succeeds; one that fails pushes it back a night. */
export function movesWords(s: Suggestion) {
  const left = refreshesLeft(s);
  if (left <= 1) return 'at the next refresh';
  const at = new Date(s.foundAt);
  at.setUTCDate(at.getUTCDate() + REFRESH_WINDOW);
  return `in ${left} refreshes (${nightDate(at.toISOString())})`;
}

/** When a later night saw it again, as a sentence says it, or null if none has. */
export function seenAgainWords(s: Suggestion) {
  if (s.lastSeen >= s.daysAgo) return null;
  if (s.lastSeen === 0) return 'last night';
  const night = new Date(s.nightStart);
  night.setUTCDate(night.getUTCDate() + s.daysAgo - s.lastSeen);
  return `on the night of ${nightDate(night.toISOString())}`;
}

/** The suggestion in the shape of the directive it would become, so the page's own sections
 * (stats, evidence, impact, the breach table) can show it. */
export function asDirective(s: Suggestion, match: SuggestionMatch, threshold: number): Directive {
  const { foundAt, nightStart } = s;
  const matched = match.matched.length;
  // Twelve weeks, as the page charts them: nothing, then the nights it has been seen on.
  const weekly = Array.from({ length: 12 }, (_, week) =>
    week === 11 ? matched * Math.min(s.nights, 4) : week === 10 ? matched * Math.max(0, s.nights - 4) : 0,
  );
  // The sample leads with the breaches that needed a person: those are the ones to read.
  const sample = [...match.real, ...match.matched.filter((i) => !isReal(i.resolution))].slice(0, 9);
  const start = new Date(nightStart).getTime();
  return {
    id: s.id,
    name: s.name,
    status: 'petitioned',
    crewId: s.crewId,
    confidence: s.confidence,
    purity: matched ? match.chatter / matched : 0,
    breachCount: weekly[10] + weekly[11],
    source: s.source,
    sourceDetail: s.sourceDetail,
    createdAt: foundAt,
    updatedAt: foundAt,
    evidence: {
      summary: `${matched} breaches ${nightWords(s)}, between ${nightClock(match.first)} and ${nightClock(match.last)}. ${s.summary}`,
      conditions: conditionsAt(s, threshold),
      window: `Last ${s.nights} nights`,
      weekly,
      medianClear: s.medianClear,
      recurrence: s.recurrence,
      referrals: match.matched.filter((i) => i.resolution === 'referred').length,
    },
    related: sample.map((i) => ({
      id: i.id,
      title: i.title,
      device: i.device,
      openedAt: new Date(start + i.minute * 60_000).toISOString(),
      resolution: i.resolution,
      minutesOpen: i.minutesOpen,
    })),
    record: [],
  };
}

/** The directive a suggestion becomes when `actor` petitions it at `at`. */
export function petitionedFrom(s: Suggestion, preview: Directive, match: SuggestionMatch, actor: string, at: string): Directive {
  return {
    ...preview,
    id: s.directiveId,
    updatedAt: at,
    record: [
      {
        at: preview.createdAt,
        actor: s.sourceDetail,
        action: 'petitioned',
        reason: `Found in the overnight refresh: ${match.matched.length} breaches with the same shape, ${match.chatter} of them chatter.`,
      },
      { at, actor, action: 'petitioned', reason: 'Put forward from the overnight suggestions for sanction.' },
    ],
  };
}
