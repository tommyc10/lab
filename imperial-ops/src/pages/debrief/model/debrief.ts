/* The debrief: every figure the look back shows, worked out from the dispatches and a scope.
 * The cause filter narrows everything except the cause list itself, which always shows every
 * cause so another can be picked. */

import { PATTERNS } from '../data/mockData';
import { CAUSES, CAUSE_LABEL, DAY, TODAY, WEEK, iso } from './labels';
import { chances } from './patterns';
import type { CauseRow, Debrief, DebriefScope, Kpi, Pattern, PatternEvidence, Dispatch, WeekRow } from './types';

export function median(values: number[]) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const share = (part: number, whole: number) => (whole > 0 ? part / whole : 0);

/** Minutes to resolve, counting only dispatches someone worked: a cancellation isn't a fix. */
const resolveTimes = (dispatches: Dispatch[]) => dispatches.filter((t) => t.outcome !== 'cancelled').map((t) => t.resolveMins);

const inScope = (systemId: string) => (t: Dispatch) => systemId === 'all' || t.systemId === systemId;

/** The dispatches in [from, to). */
const between = (dispatches: Dispatch[], from: number, to: number) => dispatches.filter((t) => t.at >= from && t.at < to);

/** Bucket dispatches into the weeks starting at `from`. */
function byWeek(dispatches: Dispatch[], from: number, weeks: number): Dispatch[][] {
  const buckets: Dispatch[][] = Array.from({ length: weeks }, () => []);
  for (const t of dispatches) {
    const w = Math.floor((t.at - from) / WEEK);
    if (w >= 0 && w < weeks) buckets[w].push(t);
  }
  return buckets;
}

/** How a pattern did over [from, to), checked against every dispatch with its system and cause. */
export function evidence(pattern: Pattern, dispatches: Dispatch[], from: number, to: number): PatternEvidence {
  const matching = dispatches.filter((t) => t.systemId === pattern.systemId && t.cause === pattern.cause);
  const hitDispatches: Dispatch[] = [];
  const strip = chances(pattern, from, to).map((chance) => {
    const end = chance + pattern.windowDays * DAY;
    const found = matching.filter((t) => t.at >= chance && t.at < end);
    hitDispatches.push(...found);
    return found.length > 0;
  });
  const hits = strip.filter(Boolean).length;
  const next = chances(pattern, TODAY, TODAY + 400 * DAY)[0];
  return {
    pattern,
    chances: strip.length,
    hits,
    confidence: share(hits, strip.length),
    strip: strip.slice(-16),
    breachShare: share(hitDispatches.filter((t) => t.outcome === 'breach').length, hitDispatches.length),
    dispatchesPerHit: hits > 0 ? hitDispatches.length / hits : 1,
    next: iso(next),
  };
}

/** The patterns for a scope: the system's own, or every one, narrowed to a cause if one is picked. Strongest first. */
export function patternsFor(dispatches: Dispatch[], systemId: string, cause: string | null, from: number, to: number) {
  return PATTERNS.filter((p) => (systemId === 'all' || p.systemId === systemId) && (!cause || p.cause === cause))
    .map((p) => evidence(p, dispatches, from, to))
    .sort((a, b) => b.confidence - a.confidence);
}

export function debrief(all: Dispatch[], scope: DebriefScope): Debrief {
  const from = TODAY - scope.weeks * WEEK;
  const before = from - scope.weeks * WEEK;
  const system = all.filter(inScope(scope.systemId));
  const current = between(system, from, TODAY);
  const previous = between(system, before, from);
  const narrow = (ts: Dispatch[]) => (scope.cause ? ts.filter((t) => t.cause === scope.cause) : ts);
  const now = narrow(current);
  const then = narrow(previous);

  const buckets = byWeek(now, from, scope.weeks);
  const weeks: WeekRow[] = buckets.map((ts, i) => {
    const row = { breach: 0, worked: 0, cancelled: 0 };
    for (const t of ts) row[t.outcome]++;
    const times = resolveTimes(ts);
    return { start: iso(from + i * WEEK), ...row, total: ts.length, medianMins: times.length ? median(times) : null };
  });

  const kpi = (pick: (ts: Dispatch[]) => number): Kpi => ({ value: pick(now), previous: pick(then), series: buckets.map(pick) });
  const breaches = (ts: Dispatch[]) => ts.filter((t) => t.outcome === 'breach').length;

  const causes: CauseRow[] = CAUSES.map((key) => {
    const ts = current.filter((t) => t.cause === key);
    return {
      key,
      label: CAUSE_LABEL[key],
      count: ts.length,
      share: share(ts.length, current.length),
      breaches: breaches(ts),
      medianMins: median(resolveTimes(ts)),
      previous: previous.filter((t) => t.cause === key).length,
    };
  }).sort((a, b) => b.count - a.count);

  const heat = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const t of now) {
    const d = new Date(t.at);
    heat[(d.getUTCDay() + 6) % 7][d.getUTCHours()]++;
  }

  return {
    scope,
    from: iso(from),
    to: iso(TODAY - DAY),
    weeks,
    kpis: {
      dispatches: kpi((ts) => ts.length),
      breaches: kpi(breaches),
      medianMins: kpi((ts) => median(resolveTimes(ts))),
      repeatShare: kpi((ts) => share(ts.filter((t) => t.repeat).length, ts.length)),
      foundShare: kpi((ts) => share(ts.filter((t) => t.cause !== 'unknown').length, ts.length)),
    },
    causes,
    heat,
    heatMax: Math.max(1, ...heat.flat()),
    dispatches: [...now].reverse(),
    patterns: patternsFor(all, scope.systemId, scope.cause, from, TODAY),
  };
}
