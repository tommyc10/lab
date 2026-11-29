/* What the bridge says, worked out from the other pages' data: the queue of things
 * waiting on a person, and how each crew's hour has gone. Nothing here is
 * stored. It's the same signals, directives and refits the other pages show, read for
 * "how is the station, and what should I look at first?" */

import { num } from '../../../lib/format';
import { MINUTE, WINDOW_MINUTES } from '../../signals/data/mockData';
import type { DirectiveAtWork, StreamSignal, Tally } from '../../signals/model/types';
import type { Refit } from '../../refits/model/types';
import { howLong, inPlace, statusOf } from '../../refits/model/refits';
import { CREWS } from '../../directives/data/mockData';
import { isLowConfidence } from '../../directives/model/policy';
import type { Crew, Directive } from '../../directives/model/types';

export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;

/** One thing waiting on a person. */
export interface Need {
  key: string;
  kind: 'Refit' | 'Petitioned directive';
  /** bad: acting on it as it stands would hurt. warn: it needs a look. plain: it's waiting. */
  tone: 'bad' | 'warn' | 'plain';
  title: string;
  why: string;
  href: string;
  crewId: string;
}

/** The queue, most pressing first: refits past their end, then petitioned directives, the risky ones first. */
export function needs(refits: Refit[], now: number, directives: Directive[], atWork: DirectiveAtWork[]): Need[] {
  const fits = new Map(atWork.map((row) => [row.directive.id, row]));

  const late: Need[] = refits
    .filter((w) => statusOf(w, now) === 'overrunning')
    .map((w) => ({
      key: w.key,
      kind: 'Refit',
      tone: 'warn',
      title: w.name,
      why: `Past its planned end by ${howLong(now - w.plannedEnd)}, and still holding signals back.`,
      href: `#/refits/${w.id}`,
      crewId: w.crewId,
    }));

  const waiting = directives
    .filter((r) => r.status === 'petitioned')
    .map((directive) => {
      const row = fits.get(directive.id);
      const hailed = row?.hailed ?? 0;
      const count = row?.count ?? 0;
      const low = isLowConfidence(directive);
      const need: Need = {
        key: directive.id,
        kind: 'Petitioned directive',
        tone: hailed > 0 ? 'bad' : low ? 'warn' : 'plain',
        title: directive.name,
        why:
          hailed > 0
            ? `Fits ${plural(count, 'signal')} this hour. ${plural(hailed, 'was a real page', 'were real pages')} it would have hidden.`
            : low
              ? `Below the confidence floor. Fits ${plural(count, 'signal')} this hour, none of them a page.`
              : count > 0
                ? `Fits ${plural(count, 'signal')} this hour, and none of them reached an officer.`
                : 'Nothing has fitted it in the last hour.',
        href: `#/directives/${directive.id}`,
        crewId: directive.crewId,
      };
      return { need, rank: hailed * 1000 + (low ? 500 : 0) + count };
    })
    .sort((a, b) => b.rank - a.rank)
    .map((row) => row.need);

  return [...late, ...waiting];
}

export interface CrewReading {
  crew: Crew;
  /** Signals from this crew in the last hour, and what became of them. */
  total: number;
  hailed: number;
  hidden: number;
  /** Pages a petitioned directive would have hidden. */
  risky: number;
  /** The hour in twelve five-minute stretches, oldest first. */
  buckets: { total: number; hailed: number }[];
  /** Refits in place for the crew, and how many of those are past their end. */
  refits: number;
  late: number;
  /** Directives for this crew waiting on a decision. */
  petitioned: number;
}

/** Every crew, the one that hailed people most first. */
export function crewReadings(signals: StreamSignal[], now: number, refits: Refit[], refitsNow: number, directives: Directive[]): CrewReading[] {
  const start = now - WINDOW_MINUTES * MINUTE;
  return CREWS.map((crew) => {
    const buckets = Array.from({ length: 12 }, () => ({ total: 0, hailed: 0 }));
    const reading = { total: 0, hailed: 0, hidden: 0, risky: 0 };
    for (const signal of signals) {
      if (signal.crewId !== crew.id) continue;
      const bucket = buckets[Math.min(11, Math.max(0, Math.floor((signal.at - start) / (5 * MINUTE))))];
      reading.total++;
      bucket.total++;
      if (signal.outcome === 'hidden') reading.hidden++;
      if (signal.outcome === 'hailed') {
        reading.hailed++;
        bucket.hailed++;
        if (signal.wouldHide) reading.risky++;
      }
    }
    const live = refits.filter((w) => w.crewId === crew.id && inPlace(w, refitsNow));
    return {
      crew,
      ...reading,
      buckets,
      refits: live.length,
      late: live.filter((w) => statusOf(w, refitsNow) === 'overrunning').length,
      petitioned: directives.filter((r) => r.crewId === crew.id && r.status === 'petitioned').length,
    };
  }).sort((a, b) => b.hailed - a.hailed || b.total - a.total);
}

export const clockFace = (ms: number, seconds = false) =>
  new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: seconds ? '2-digit' : undefined });

export const dayFace = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');

/** The tone a status dot takes: red would hurt, orange needs a look, amber is waiting. */
export const TONE_COLOR = { bad: 'var(--red)', warn: 'var(--orange)', plain: 'var(--amber)' } as const;

/** The tone a crew takes, by the most pressing thing of its that is waiting. */
export const toneOf = (g: CrewReading) => (g.risky > 0 ? 'bad' : g.late > 0 ? 'warn' : g.petitioned > 0 ? 'plain' : null);

/** Everything the page shows. */
export interface Station {
  /** The stream's time. It moves when a signal arrives. */
  now: number;
  signals: StreamSignal[];
  counts: Tally;
  queue: Need[];
  crews: CrewReading[];
}
