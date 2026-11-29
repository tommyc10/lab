/* The debrief is a replay: today's logic run over dispatches that have already happened. It
 * answers "if the system's active directives and sanctioned refits had been in place, which
 * past dispatches would they explain?" It is retrospective, never a projection.
 *
 * Every figure on the page comes from replay() below. Components never add anything up.
 *
 * Three things the shape refuses to blur:
 *   - A dispatch's lifecycle (open, closed, cancelled, other) is what happened to it. Closed is
 *     an outcome, not a verdict: nobody knows a closed dispatch was chatter.
 *   - Each dispatch gets one verdict, so the verdicts add up to the total. A dispatch a directive and a
 *     refit both explain is counted once, as "both". Per-source counts overlap and never add.
 *   - Unknown is not zero. A directive that needs a field the dispatch never recorded, or a time with
 *     no change calendar, gives "unknown", never "no match". */

import type { DirectiveStatus } from '../../directives/model/types';
import { DAY, WEEK, iso } from './labels';
import type { CauseKey, Dispatch } from './types';

/* ---------- the source: dispatches, and the logic to replay over them ---------- */

export type Lifecycle = 'open' | 'closed' | 'cancelled' | 'other';
export type ClosedBy = 'hand' | 'auto';

/** What happened to a dispatch, beyond its cause. `other` is merged into another dispatch or moved
 *  to another group. */
export type DispatchLife =
  | { lifecycle: 'open' | 'cancelled' | 'other' }
  | { lifecycle: 'closed'; closedBy: ClosedBy };

/** A directive, as the replay sees it: which dispatches its conditions would catch. */
export interface ReplayDirective {
  id: string;
  name: string;
  /** As it stands now (current replay) or stood on the day (an extract). */
  status: DirectiveStatus;
  systemId: string;
  devices: string[];
  causes: CauseKey[];
  /** Of the dispatches on those devices with those causes, the share the directive's other conditions catch. */
  share: number;
  /** A field the directive reads that the dispatch store only kept from a date. Older dispatches can't be evaluated. */
  needs?: { field: string; since: number };
}

/** A sanctioned refit and every time it ran. */
export interface ReplayRefit {
  id: string;
  name: string;
  systemId: string;
  devices: string[];
  /** In words: "Tuesdays, 02:00 to 04:00". */
  schedule: string;
  /** [start, end) in epoch ms, oldest first. */
  runs: [number, number][];
}

/** A stretch of time when something the replay needs wasn't there. */
export interface Gap {
  /** 'all' or a system id. */
  systemId: string;
  from: number;
  to: number;
  what: 'change calendar';
  why: string;
}

export interface ReplaySource {
  dispatches: Dispatch[];
  life: (t: Dispatch) => DispatchLife;
  directives: ReplayDirective[];
  refits: ReplayRefit[];
  gaps: Gap[];
}

export interface ReplayScope {
  systemId: string; // or 'all'
  from: number;
  to: number;
}

/* ---------- per dispatch ---------- */

export type DirectiveVerdict = 'match' | 'no-match' | 'unevaluable';

/** One verdict per dispatch. The groups add up to the total; the kinds inside each group too. */
export type Verdict = 'directive' | 'refit' | 'both' | 'hypothetical' | 'none' | 'unevaluable' | 'unavailable';
export type VerdictGroup = 'explained' | 'unexplained' | 'unknown';

export const GROUP_OF: Record<Verdict, VerdictGroup> = {
  directive: 'explained',
  refit: 'explained',
  both: 'explained',
  hypothetical: 'unexplained',
  none: 'unexplained',
  unevaluable: 'unknown',
  unavailable: 'unknown',
};

export const VERDICTS: Verdict[] = ['directive', 'both', 'refit', 'hypothetical', 'none', 'unevaluable', 'unavailable'];
export const GROUPS: VerdictGroup[] = ['explained', 'unexplained', 'unknown'];

export interface DirectiveCheck {
  directive: ReplayDirective;
  verdict: DirectiveVerdict;
}

export interface Replayed {
  dispatch: Dispatch;
  life: DispatchLife;
  /** Every directive for the dispatch's system, active ones first. */
  checks: DirectiveCheck[];
  /** The refit run that covered it, if one did. */
  refit: { refit: ReplayRefit; run: [number, number] } | null;
  /** Whether the change calendar was there for the time it arrived. */
  calendar: 'there' | Gap;
  verdict: Verdict;
}

/* ---------- the report ---------- */

export interface SourceRow {
  id: string;
  name: string;
  kind: 'directive' | 'refit';
  status?: DirectiveStatus;
  /** Dispatches closed by hand it matches. Overlaps with other rows. */
  matches: number;
  /** Of those, the ones nothing else explains. */
  only: number;
  /** Of those, the ones that became breaches: what softening it would have touched. */
  breaches: number;
  /** For a directive: closed-by-hand dispatches it couldn't evaluate. */
  unevaluable: number;
}

/** Dispatches closed by hand that nothing explains, gathered where they keep landing. */
export interface GapCluster {
  key: string;
  systemId: string;
  device: string;
  cause: CauseKey;
  count: number;
  breaches: number;
  lastAt: number;
  /** Dispatches in each of the last 12 weeks of the scope, oldest first. */
  weekly: number[];
}

export interface UnknownReason {
  key: string;
  verdict: 'unevaluable' | 'unavailable';
  /** "DIR-0401 reads metric.calibration_drift_pct" */
  title: string;
  /** "Not recorded before 12 May" */
  detail: string;
  count: number;
}

export interface WeekVerdicts {
  start: string;
  explained: number;
  unexplained: number;
  unknown: number;
  total: number;
}

export interface Replay {
  scope: ReplayScope;
  /** Everything in the scope, newest first, with its replay. */
  dispatches: Replayed[];
  population: Record<Lifecycle, number> & { closedByHand: number; closedAuto: number; total: number };
  /** Closed by hand only: each dispatch once. */
  verdicts: Record<Verdict, number>;
  groups: Record<VerdictGroup, number>;
  activeDirectives: number;
  refits: number;
  sources: SourceRow[];
  /** Petitioned and inactive directives: what they would match, hypothetically. */
  hypothetical: SourceRow[];
  gaps: GapCluster[];
  unknowns: UnknownReason[];
  weeks: WeekVerdicts[];
}

/* ---------- the replay ---------- */

/** "superlaser-*" style patterns, the way directives and refits write devices. */
export const deviceMatches = (patterns: string[], device: string) =>
  patterns.some((p) => (p.endsWith('*') ? device.startsWith(p.slice(0, -1)) : device === p));

/** A number in [0, 1) that's the same for the same dispatch and directive every time. */
function stable(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

export const isHandClosed = (life: DispatchLife) => life.lifecycle === 'closed' && life.closedBy === 'hand';

function check(directive: ReplayDirective, t: Dispatch): DirectiveVerdict {
  if (directive.systemId !== t.systemId || !deviceMatches(directive.devices, t.device) || !directive.causes.includes(t.cause)) return 'no-match';
  if (directive.needs && t.at < directive.needs.since) return 'unevaluable';
  return stable(`${t.id}:${directive.id}`) < directive.share ? 'match' : 'no-match';
}

/** Directives that the system runs today. Petitioned and inactive ones are replayed apart, as hypotheses. */
export const isLive = (r: ReplayDirective) => r.status === 'active';

function judge(checks: DirectiveCheck[], covered: boolean, calendar: Replayed['calendar']): Verdict {
  const live = checks.filter((c) => isLive(c.directive));
  const ruled = live.some((c) => c.verdict === 'match');
  if (ruled && covered) return 'both';
  if (ruled) return 'directive';
  if (covered) return 'refit';
  // Nothing known explains it. Before calling it a miss, make sure nothing was unknown.
  if (live.some((c) => c.verdict === 'unevaluable')) return 'unevaluable';
  if (calendar !== 'there') return 'unavailable';
  if (checks.some((c) => !isLive(c.directive) && c.verdict === 'match')) return 'hypothetical';
  return 'none';
}

export function replayDispatch(source: ReplaySource, t: Dispatch): Replayed {
  const checks = source.directives
    .filter((r) => r.systemId === t.systemId)
    .sort((a, b) => Number(isLive(b)) - Number(isLive(a)))
    .map((directive) => ({ directive, verdict: check(directive, t) }));
  const gap = source.gaps.find((g) => (g.systemId === 'all' || g.systemId === t.systemId) && t.at >= g.from && t.at < g.to);
  let refit: Replayed['refit'] = null;
  if (!gap) {
    for (const w of source.refits) {
      if (w.systemId !== t.systemId || !deviceMatches(w.devices, t.device)) continue;
      const run = w.runs.find(([s, e]) => t.at >= s && t.at < e);
      if (run) {
        refit = { refit: w, run };
        break;
      }
    }
  }
  const calendar = gap ?? 'there';
  return { dispatch: t, life: source.life(t), checks, refit, calendar, verdict: judge(checks, refit !== null, calendar) };
}

const zeros = <K extends string>(keys: readonly K[]) => Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;

export function replay(source: ReplaySource, scope: ReplayScope): Replay {
  const inScope = source.dispatches.filter(
    (t) => t.at >= scope.from && t.at < scope.to && (scope.systemId === 'all' || t.systemId === scope.systemId),
  );
  const directives = source.directives.filter((r) => scope.systemId === 'all' || r.systemId === scope.systemId);
  const refits = source.refits.filter((w) => scope.systemId === 'all' || w.systemId === scope.systemId);
  const replayed = inScope.map((t) => replayDispatch(source, t));
  const hand = replayed.filter((r) => isHandClosed(r.life));

  const population = { ...zeros(['open', 'closed', 'cancelled', 'other'] as const), closedByHand: 0, closedAuto: 0, total: replayed.length };
  for (const r of replayed) {
    population[r.life.lifecycle]++;
    if (r.life.lifecycle === 'closed') population[r.life.closedBy === 'hand' ? 'closedByHand' : 'closedAuto']++;
  }

  const verdicts = zeros(VERDICTS);
  const groups = zeros(GROUPS);
  for (const r of hand) {
    verdicts[r.verdict]++;
    groups[GROUP_OF[r.verdict]]++;
  }

  const directiveRow = (directive: ReplayDirective): SourceRow => {
    const row: SourceRow = { id: directive.id, name: directive.name, kind: 'directive', status: directive.status, matches: 0, only: 0, breaches: 0, unevaluable: 0 };
    for (const r of hand) {
      const mine = r.checks.find((c) => c.directive.id === directive.id);
      if (!mine) continue;
      if (mine.verdict === 'unevaluable') row.unevaluable++;
      if (mine.verdict !== 'match') continue;
      row.matches++;
      if (r.dispatch.outcome === 'breach') row.breaches++;
      const others = r.checks.some((c) => c.directive.id !== directive.id && isLive(c.directive) && c.verdict === 'match') || r.refit !== null;
      if (!others) row.only++;
    }
    return row;
  };

  const refitRow = (w: ReplayRefit): SourceRow => {
    const row: SourceRow = { id: w.id, name: w.name, kind: 'refit', matches: 0, only: 0, breaches: 0, unevaluable: 0 };
    for (const r of hand) {
      if (r.refit?.refit.id !== w.id) continue;
      row.matches++;
      if (r.dispatch.outcome === 'breach') row.breaches++;
      if (r.verdict === 'refit') row.only++;
    }
    return row;
  };

  const byMatches = (a: SourceRow, b: SourceRow) => b.matches - a.matches || a.id.localeCompare(b.id);
  const sources = [...directives.filter(isLive).map(directiveRow), ...refits.map(refitRow)].sort(byMatches);
  const hypothetical = directives
    .filter((r) => !isLive(r))
    .map(directiveRow)
    .map((row) => ({ ...row, only: hand.filter((r) => r.verdict === 'hypothetical' && r.checks.some((c) => c.directive.id === row.id && c.verdict === 'match')).length }))
    .sort(byMatches);

  // Where the gaps keep landing: same device, same cause.
  const lastWeeks = 12;
  const weeksFrom = scope.to - lastWeeks * WEEK;
  const clusters = new Map<string, GapCluster>();
  for (const r of hand) {
    if (r.verdict !== 'none') continue;
    const t = r.dispatch;
    const key = `${t.systemId}:${t.device}:${t.cause}`;
    const c = clusters.get(key) ?? { key, systemId: t.systemId, device: t.device, cause: t.cause, count: 0, breaches: 0, lastAt: 0, weekly: Array<number>(lastWeeks).fill(0) };
    c.count++;
    if (t.outcome === 'breach') c.breaches++;
    c.lastAt = Math.max(c.lastAt, t.at);
    const w = Math.floor((t.at - weeksFrom) / WEEK);
    if (w >= 0 && w < lastWeeks) c.weekly[w]++;
    clusters.set(key, c);
  }
  const gaps = [...clusters.values()].sort((a, b) => b.count - a.count).slice(0, 8);

  // Why the unknowns are unknown.
  const reasons = new Map<string, UnknownReason>();
  for (const r of hand) {
    if (r.verdict === 'unevaluable') {
      for (const c of r.checks) {
        if (!isLive(c.directive) || c.verdict !== 'unevaluable' || !c.directive.needs) continue;
        const key = `directive:${c.directive.id}`;
        const reason = reasons.get(key) ?? {
          key,
          verdict: 'unevaluable' as const,
          title: `${c.directive.id} reads ${c.directive.needs.field}`,
          detail: `Not recorded before ${dayMonthYear(c.directive.needs.since)}`,
          count: 0,
        };
        reason.count++;
        reasons.set(key, reason);
      }
    } else if (r.verdict === 'unavailable' && r.calendar !== 'there') {
      const g = r.calendar;
      const key = `gap:${g.systemId}:${g.from}`;
      const reason = reasons.get(key) ?? { key, verdict: 'unavailable' as const, title: `No change calendar, ${dayMonth(g.from)} to ${dayMonth(g.to - 1)}`, detail: g.why, count: 0 };
      reason.count++;
      reasons.set(key, reason);
    }
  }
  const unknowns = [...reasons.values()].sort((a, b) => b.count - a.count);

  const weekCount = Math.round((scope.to - scope.from) / WEEK);
  const weeks: WeekVerdicts[] = Array.from({ length: weekCount }, (_, i) => ({ start: iso(scope.from + i * WEEK), explained: 0, unexplained: 0, unknown: 0, total: 0 }));
  for (const r of hand) {
    const w = weeks[Math.floor((r.dispatch.at - scope.from) / WEEK)];
    if (!w) continue;
    w[GROUP_OF[r.verdict]]++;
    w.total++;
  }

  return {
    scope,
    dispatches: replayed.reverse(),
    population,
    verdicts,
    groups,
    activeDirectives: directives.filter(isLive).length,
    refits: refits.length,
    sources,
    hypothetical,
    gaps,
    unknowns,
    weeks,
  };
}

const dayMonth = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayMonthYear = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** The day before `to`, for "to 27 Sept" when `to` is exclusive. */
export const lastDay = (to: number) => to - DAY;
