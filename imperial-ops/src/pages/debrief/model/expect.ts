/* What's known about a run before it lands, so its skeleton can be drawn to fit: the dates and
 * system it covers, and how many directives, refits and gaps in the records are in that scope.
 * No results in here. A figure's own length is the one guess: digits() says how long a figure
 * usually is over a scope this big. */

import { num } from '../../../lib/format';
import { SYSTEMS } from '../data/mockData';
import { WEEK } from './labels';
import { isLive, type ReplayScope, type ReplaySource, type Verdict } from './replay';

/** Dispatches a week, across every system: about what the fleet raises. */
const A_WEEK = 90;

/** About what share of all dispatches each figure is. */
const SHARE = {
  total: 1,
  closedByHand: 0.55,
  closedAuto: 0.11,
  cancelled: 0.27,
  open: 0.03,
  other: 0.04,
  explained: 0.1,
  unexplained: 0.41,
  unknown: 0.033,
  none: 0.39,
  hypothetical: 0.025,
  directive: 0.062,
  both: 0.003,
  refit: 0.038,
  unevaluable: 0.017,
  unavailable: 0.016,
};

export interface Expect {
  scope: ReplayScope;
  weeks: number;
  directives: number;
  refits: number;
  /** Petitioned and inactive directives. */
  hypothetical: number;
  /** What the replay could trip on, one per reason. */
  unknowns: ('unevaluable' | 'unavailable')[];
  /** A figure as long as this one usually is, all zeros: "0,000". For its width, never to read. */
  digits: (figure: keyof typeof SHARE) => string;
}

export function expectRun({ directives, refits, gaps }: Omit<ReplaySource, 'dispatches' | 'life'>, scope: ReplayScope): Expect {
  const inScope = (systemId: string) => scope.systemId === 'all' || systemId === scope.systemId;
  const mine = directives.filter((r) => inScope(r.systemId));
  const live = mine.filter(isLive);
  const weeks = Math.round((scope.to - scope.from) / WEEK);
  const typical = (weeks * A_WEEK) / (scope.systemId === 'all' ? 1 : SYSTEMS.length);
  return {
    scope,
    weeks,
    directives: live.length,
    refits: refits.filter((w) => inScope(w.systemId)).length,
    hypothetical: mine.length - live.length,
    unknowns: [
      ...gaps.filter((g) => (g.systemId === 'all' || inScope(g.systemId)) && g.from < scope.to && g.to > scope.from).map(() => 'unavailable' as const),
      ...live.filter((r) => r.needs && r.needs.since > scope.from).map(() => 'unevaluable' as const),
    ],
    digits: (figure) => num(Math.round(typical * SHARE[figure])).replace(/\d/g, '0'),
  };
}

/** The verdicts a run like this can reach: with no refits in scope, none can explain anything. */
export function possible(expect: Expect, verdict: Verdict): boolean {
  switch (verdict) {
    case 'none':
      return true;
    case 'hypothetical':
      return expect.hypothetical > 0;
    case 'directive':
      return expect.directives > 0;
    case 'refit':
      return expect.refits > 0;
    case 'both':
      return expect.directives > 0 && expect.refits > 0;
    case 'unevaluable':
    case 'unavailable':
      return expect.unknowns.includes(verdict);
  }
}
