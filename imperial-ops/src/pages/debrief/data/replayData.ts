/* What the replay runs over, made up but deterministic. In the real app this file is replaced
 * by the fleet computer's matchers, the change calendar and the dispatch store's closure fields.
 *
 * The directives are the Directives page's own (same ids, names, and statuses read live from its store);
 * this file only says which of the debrief's dispatches each directive's conditions would catch. The
 * refits are the change calendar's recurring sanctioned refits, run back through the history.
 * The history is shaped so the replay has something true to find: recalibration refits cover
 * the motivator faults on Tuesdays but not the ones the day after, the filter swap explains
 * life support's Sunday sensor alarms, the key rotation refit covers certificate dispatches that
 * were real breaches, and two fields the directives read were only recorded from a date. */

import type { Directive } from '../../directives/model/types';
import { DAY, TODAY, WEEK } from '../model/labels';
import type { Gap, ReplayDirective, ReplaySource, ReplayRefit, DispatchLife } from '../model/replay';
import type { Dispatch } from '../model/types';
import { HISTORY_START, DISPATCHES } from './mockData';

const HOUR = 3_600_000;

/* ---------- directives: which dispatches each one's conditions would catch ---------- */

type Matcher = Omit<ReplayDirective, 'name' | 'status'>;

export const MATCHERS: Matcher[] = [
  { id: 'DIR-0412', systemId: 'tractor', devices: ['tb-*'], causes: ['hardware', 'overload', 'unknown', 'upstream'], share: 0.55 },
  { id: 'DIR-0419', systemId: 'reactor', devices: ['core-cell-*'], causes: ['hardware', 'unknown'], share: 0.4 },
  { id: 'DIR-0388', systemId: 'facilities', devices: ['turbolift-*', 'blast-door-svc'], causes: ['hardware', 'unknown', 'calibration'], share: 0.6 },
  { id: 'DIR-0430', systemId: 'facilities', devices: ['blast-door-svc'], causes: ['hardware'], share: 0.5 },
  {
    id: 'DIR-0401',
    systemId: 'hyperdrive',
    devices: ['motivator-*', 'hd-coolant'],
    causes: ['hardware'],
    share: 0.7,
    needs: { field: 'metric.calibration_drift_pct', since: TODAY - 19 * WEEK + 3 * DAY },
  },
  { id: 'DIR-0433', systemId: 'hyperdrive', devices: ['hd-nav-comp'], causes: ['calibration', 'unknown', 'hardware'], share: 0.5 },
  { id: 'DIR-0376', systemId: 'hangar', devices: ['tie-launch-ctl', 'flight-roster'], causes: ['calibration', 'unknown', 'upstream'], share: 0.6 },
  { id: 'DIR-0395', systemId: 'hangar', devices: ['hangar-launch-net'], causes: ['install'], share: 0.3 },
  { id: 'DIR-0421', systemId: 'detention', devices: ['cell-lock-*'], causes: ['hardware', 'unknown'], share: 0.55 },
  { id: 'DIR-0360', systemId: 'detention', devices: ['det-*'], causes: ['overload', 'unknown', 'calibration'], share: 0.6 },
  {
    id: 'DIR-0409',
    systemId: 'holonet',
    devices: ['comlink-relay-*', 'holonet-gw'],
    causes: ['comms', 'upstream'],
    share: 0.65,
    needs: { field: 'metric.packet_loss_pct', since: TODAY - 9 * WEEK + 2 * DAY },
  },
  { id: 'DIR-0426', systemId: 'holonet', devices: ['comlink-*'], causes: ['codes', 'comms'], share: 0.7 },
  { id: 'DIR-0380', systemId: 'holonet', devices: ['holonet-gw'], causes: ['upstream'], share: 0.3 },
  { id: 'DIR-0415', systemId: 'armory', devices: ['inventory-core', 'requisition-q'], causes: ['calibration', 'unknown', 'overload'], share: 0.65 },
  { id: 'DIR-0428', systemId: 'armory', devices: ['armory-requisitions'], causes: ['calibration', 'install'], share: 0.4 },
  { id: 'DIR-0366', systemId: 'reactor', devices: ['plasma-loop-*', 'grid-feed-*', 'core-cell-*'], causes: ['overload', 'unknown'], share: 0.55 },
  { id: 'DIR-0435', systemId: 'reactor', devices: ['reactor-mgr'], causes: ['install', 'calibration'], share: 0.35 },
  { id: 'DIR-0371', systemId: 'lifesupport', devices: ['o2-sensor-grid'], causes: ['hardware'], share: 0.4 },
  { id: 'DIR-0424', systemId: 'lifesupport', devices: ['scrubber-*'], causes: ['overload', 'unknown'], share: 0.5 },
  { id: 'DIR-0392', systemId: 'facilities', devices: ['hvac-*'], causes: ['unknown'], share: 0.4 },
];

/** The replay's directives, named and statused from the Directives page's store. A directive the store no
 *  longer has isn't replayed. */
export function directivesFrom(store: Pick<Directive, 'id' | 'name' | 'status'>[], statusOverride?: Record<string, Directive['status']>): ReplayDirective[] {
  const byId = new Map(store.map((r) => [r.id, r]));
  return MATCHERS.flatMap((m) => {
    const directive = byId.get(m.id);
    return directive ? [{ ...m, name: directive.name, status: statusOverride?.[m.id] ?? directive.status }] : [];
  });
}

/* ---------- sanctioned refits, run back through the history ---------- */

/** Every [start, end) from `from` to TODAY at the given hours on matching days. */
function runs(test: (day: Date, index: number) => boolean, startHour: number, hours: number, from = HISTORY_START): [number, number][] {
  const out: [number, number][] = [];
  for (let t = from, i = 0; t < TODAY; t += DAY, i++) {
    if (!test(new Date(t), i)) continue;
    const start = t + startHour * HOUR;
    out.push([start, start + hours * HOUR]);
  }
  return out;
}

const weekday = (d: Date) => (d.getUTCDay() + 6) % 7; // 0 = Monday
const FILTER_ANCHOR = Date.parse('2025-10-05');

export const REFITS: ReplayRefit[] = [
  {
    id: 'RFT-2304',
    name: 'Motivator recalibration',
    systemId: 'hyperdrive',
    devices: ['motivator-*'],
    schedule: 'Tuesdays, 01:00 to 07:00',
    runs: runs((d) => weekday(d) === 1, 1, 6),
  },
  {
    id: 'RFT-2356',
    name: 'Atmosphere recycler filter swap',
    systemId: 'lifesupport',
    devices: ['atmo-recycler-*', 'scrubber-*', 'o2-sensor-grid'],
    schedule: 'Every fourth Sunday, 00:00 to 06:00',
    runs: runs((d) => Math.round((d.getTime() - FILTER_ANCHOR) / DAY) % 28 === 0, 0, 6),
  },
  {
    id: 'RFT-2317',
    name: 'Squadron cold-start drills',
    systemId: 'hangar',
    devices: ['tie-launch-ctl'],
    schedule: 'Mondays and Thursdays, 05:00 to 07:00',
    runs: runs((d) => weekday(d) === 0 || weekday(d) === 3, 5, 2),
  },
  {
    id: 'RFT-2362',
    name: 'Hangar install rotation',
    systemId: 'hangar',
    devices: ['hangar-launch-net', 'flight-roster', 'tie-launch-ctl'],
    schedule: 'Tuesday to Thursday, 13:00 to 18:00',
    runs: runs((d) => weekday(d) >= 1 && weekday(d) <= 3, 13, 5),
  },
  {
    id: 'RFT-2280',
    name: 'Comlink key rotation',
    systemId: 'holonet',
    devices: ['comlink-*'],
    schedule: 'Daily, 00:00 to 00:20',
    // The refit is twenty minutes; alarms from it run on for about an hour after.
    runs: runs(() => true, 0, 1.2),
  },
  {
    id: 'RFT-2291',
    name: 'Reactor load rebalance',
    systemId: 'reactor',
    devices: ['grid-feed-*', 'plasma-loop-*'],
    schedule: 'Every watch change, 30 min',
    runs: [6, 14, 22].flatMap((h) => runs(() => true, h, 0.5)).sort((a, b) => a[0] - b[0]),
  },
  {
    id: 'RFT-2373',
    name: 'Evening load shed, reactor grid',
    systemId: 'reactor',
    devices: ['grid-feed-*', 'core-cell-*'],
    schedule: 'Daily, 18:00 to 21:00',
    runs: runs(() => true, 18, 3),
  },
  {
    id: 'RFT-2190',
    name: 'Spring relay overhaul, HoloNet',
    systemId: 'holonet',
    devices: ['holonet-gw', 'isb-dispatch'],
    schedule: 'One-off, nightly for five weeks',
    runs: runs((d) => d.getTime() >= HISTORY_START + 80 * WEEK && d.getTime() < HISTORY_START + 85 * WEEK, 20, 8),
  },
  {
    id: 'RFT-2345',
    name: 'Armory requisitions install',
    systemId: 'armory',
    devices: ['armory-requisitions', 'requisition-q'],
    schedule: 'Every other Wednesday, 18:00 to 20:00',
    runs: runs((d, i) => weekday(d) === 2 && Math.floor(i / 7) % 2 === 0, 18, 2),
  },
];

/* ---------- when the change calendar wasn't there ---------- */

export const GAPS: Gap[] = [
  {
    systemId: 'all',
    from: TODAY - 11 * WEEK + DAY,
    to: TODAY - 11 * WEEK + 6 * DAY,
    what: 'change calendar',
    why: 'The calendar export failed and was never backfilled.',
  },
  {
    systemId: 'hangar',
    from: TODAY - 31 * WEEK,
    to: TODAY - 29 * WEEK - 3 * DAY,
    what: 'change calendar',
    why: 'Hangar Ops kept its refits in a spreadsheet then.',
  },
];

/* ---------- what happened to each dispatch ---------- */

function stable(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

const lives = new Map<string, DispatchLife>();

/** A dispatch's lifecycle. It never changes the dispatch itself, so the projection reads the same history. */
export function lifeOf(t: Dispatch): DispatchLife {
  const known = lives.get(t.id);
  if (known) return known;
  const u = stable(t.id);
  const v = stable(`${t.id}:closed`);
  const age = TODAY - t.at;
  const stillOpen = age < 5 * DAY ? 0.45 : age < 21 * DAY ? 0.08 : 0.006;
  const life: DispatchLife =
    u < stillOpen
      ? { lifecycle: 'open' }
      : t.outcome === 'cancelled'
        ? { lifecycle: 'cancelled' }
        : u > 0.935
          ? { lifecycle: 'other' }
          : { lifecycle: 'closed', closedBy: t.outcome === 'breach' || v > (t.cause === 'unknown' ? 0.45 : 0.2) ? 'hand' : 'auto' };
  lives.set(t.id, life);
  return life;
}

export const source = (directives: ReplayDirective[], refits = REFITS, gaps = GAPS): ReplaySource => ({ dispatches: DISPATCHES, life: lifeOf, directives, refits, gaps });

/* ---------- historical extracts: past runs, frozen ---------- */

export interface Extract {
  id: string;
  /** What it was for, in a few words. */
  title: string;
  ranAt: number;
  by: string;
  systemId: string;
  from: number;
  to: number;
  /** Directive statuses on the day it ran, where they differ from today's. */
  statusThen: Record<string, Directive['status']>;
  /** Refits sanctioned on the day it ran. */
  refitIds: string[];
  gaps: Gap[];
  /** Rows the dispatch store gave it before it dropped any. */
  dropped: { duplicates: number; noDevice: number };
}

const ALL_REFITS = REFITS.map((w) => w.id);
const at = (date: string) => Date.parse(`${date}T00:00:00Z`);

export const EXTRACTS: Extract[] = [
  {
    id: 'EXT-0031',
    title: 'Summer quarter, every system',
    ranAt: at('2026-09-01') + 7 * HOUR,
    by: 'Lieutenant Tanbris',
    systemId: 'all',
    from: at('2026-06-01'),
    to: at('2026-08-31'),
    statusThen: { 'DIR-0401': 'petitioned', 'DIR-0409': 'inactive' },
    refitIds: ALL_REFITS.filter((id) => id !== 'RFT-2345'),
    gaps: GAPS,
    dropped: { duplicates: 31, noDevice: 12 },
  },
  {
    id: 'EXT-0027',
    title: 'Spring quarter, every system',
    ranAt: at('2026-06-02') + 9 * HOUR,
    by: 'Commander Praji',
    systemId: 'all',
    from: at('2026-03-02'),
    to: at('2026-06-01'),
    statusThen: { 'DIR-0401': 'petitioned', 'DIR-0409': 'inactive', 'DIR-0376': 'petitioned' },
    refitIds: ALL_REFITS.filter((id) => id !== 'RFT-2345'),
    gaps: GAPS,
    dropped: { duplicates: 44, noDevice: 19 },
  },
  {
    id: 'EXT-0024',
    title: 'HoloNet, first quarter',
    ranAt: at('2026-04-01') + 14 * HOUR,
    by: 'Admiral Piett',
    systemId: 'holonet',
    from: at('2026-01-05'),
    to: at('2026-03-30'),
    statusThen: { 'DIR-0409': 'inactive', 'DIR-0426': 'petitioned' },
    refitIds: ['RFT-2280', 'RFT-2190'],
    gaps: [
      {
        systemId: 'holonet',
        from: at('2026-01-05'),
        to: at('2026-01-19'),
        what: 'change calendar',
        why: 'The calendar moved systems; its first fortnight of the year never came across.',
      },
    ],
    dropped: { duplicates: 9, noDevice: 27 },
  },
];

export const extractById = (id?: string) => EXTRACTS.find((e) => e.id === id);
