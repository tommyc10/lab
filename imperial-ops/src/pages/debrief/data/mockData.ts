/* Two years of dispatches, made up but deterministic: the same every load. In the real app this
 * file is replaced by the dispatch store and the probe droid; nothing else changes.
 *
 * The history is shaped so the page has something true to find: each system has its usual
 * causes, causes keep their own hours, an overhaul in the spring made a rough month, time to
 * resolve has been coming down, and six patterns are planted at the rate their evidence shows. */

import { CREWS } from '../../directives/data/mockData';
import { DAY, TODAY, WEEK } from '../model/labels';
import { chances } from '../model/patterns';
import type { CauseKey, Outcome, Pattern, Dispatch } from '../model/types';

export const HISTORY_WEEKS = 104;
export const HISTORY_START = TODAY - HISTORY_WEEKS * WEEK;

export const SYSTEMS = CREWS.map((g) => ({ id: g.id, name: g.name, unit: g.unit }));
export const systemName = (id: string) => SYSTEMS.find((s) => s.id === id)?.name ?? 'All systems';

export const PATTERNS: Pattern[] = [
  {
    id: 'PAT-01',
    title: 'Motivator faults the day after recalibration',
    systemId: 'hyperdrive',
    cause: 'hardware',
    cadence: { kind: 'weekday', day: 2 },
    when: 'Every Wednesday',
    windowDays: 1,
    action: 'Stage a spare motivator before Tuesday’s refit',
  },
  {
    id: 'PAT-02',
    title: 'Comlink certificates lapse every 91 days',
    systemId: 'holonet',
    cause: 'codes',
    cadence: { kind: 'cycle', everyDays: 91, anchor: '2025-10-14' },
    when: 'Every 91 days',
    windowDays: 1,
    action: 'Rotate the comlink certificates before they lapse',
  },
  {
    id: 'PAT-03',
    title: 'Reactor capacity runs short at month end',
    systemId: 'reactor',
    cause: 'overload',
    cadence: { kind: 'month-end', daysBefore: 3 },
    when: 'Last 3 days of the month',
    windowDays: 3,
    action: 'Bring the reserve cells online on the 27th',
  },
  {
    id: 'PAT-04',
    title: 'Thursday installs break the hangar',
    systemId: 'hangar',
    cause: 'install',
    cadence: { kind: 'weekday', day: 3 },
    when: 'Every Thursday',
    windowDays: 1,
    action: 'Move hangar installs to Tuesday mornings',
  },
  {
    id: 'PAT-05',
    title: 'Sensor faults follow the four-weekly filter swap',
    systemId: 'lifesupport',
    cause: 'hardware',
    cadence: { kind: 'cycle', everyDays: 28, anchor: '2025-10-05' },
    when: 'Every 4 weeks, Sunday',
    windowDays: 2,
    action: 'Recalibrate the atmosphere sensors after each swap',
  },
  {
    id: 'PAT-06',
    title: 'Monday morning upstream timeouts',
    systemId: 'tractor',
    cause: 'upstream',
    cadence: { kind: 'weekday', day: 0 },
    when: 'Every Monday, 08:00',
    windowDays: 1,
    action: 'Ask the power grid crew about their Monday restarts',
  },
];

/** How often each planted pattern actually happens. */
const PATTERN_RATE: Record<string, number> = { 'PAT-01': 0.74, 'PAT-02': 1, 'PAT-03': 0.72, 'PAT-04': 0.58, 'PAT-05': 0.84, 'PAT-06': 0.36 };
/** The hour a planted pattern's dispatches arrive. */
const PATTERN_HOUR: Record<string, number> = { 'PAT-01': 6, 'PAT-02': 0, 'PAT-03': 19, 'PAT-04': 15, 'PAT-05': 3, 'PAT-06': 8 };

/* ---------- deterministic generation helpers ---------- */

function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weighted<K extends string | number>(r: () => number, weights: [K, number][]): K {
  let at = r() * weights.reduce((n, [, w]) => n + w, 0);
  for (const [key, w] of weights) if ((at -= w) < 0) return key;
  return weights[weights.length - 1][0];
}

/** Roughly normal, mean 0 and sd 1. */
const gauss = (r: () => number) => (r() + r() + r() + r() - 2) * 1.73;

/* ---------- what each system and cause looks like ---------- */

const BASE: Record<string, number> = {
  reactor: 11,
  tractor: 5,
  facilities: 8,
  detention: 4,
  lifesupport: 7,
  hyperdrive: 6,
  hangar: 9,
  holonet: 10,
  armory: 5,
};

const CAUSE_MIX: Record<CauseKey, number> = { install: 18, calibration: 14, overload: 15, hardware: 14, upstream: 12, comms: 10, codes: 2, unknown: 15 };

const SYSTEM_MIX: Record<string, Partial<Record<CauseKey, number>>> = {
  hangar: { install: 32 },
  hyperdrive: { hardware: 30 },
  holonet: { comms: 22, codes: 4 },
  reactor: { overload: 30 },
  lifesupport: { hardware: 24 },
  tractor: { upstream: 22 },
  armory: { calibration: 22 },
};

const DEVICES: Record<string, string[]> = {
  reactor: ['core-cell-04', 'reactor-mgr', 'plasma-loop-2', 'grid-feed-A'],
  tractor: ['tb-emitter-7', 'tb-control', 'tb-power-bus'],
  facilities: ['turbolift-12', 'blast-door-svc', 'hvac-deck-9'],
  detention: ['cell-lock-AA23', 'det-cam-net', 'det-access'],
  lifesupport: ['atmo-recycler-3', 'o2-sensor-grid', 'scrubber-B'],
  hyperdrive: ['motivator-x2', 'hd-nav-comp', 'hd-coolant'],
  hangar: ['tie-launch-ctl', 'hangar-launch-net', 'flight-roster'],
  holonet: ['comlink-relay-5', 'holonet-gw', 'isb-dispatch'],
  armory: ['inventory-core', 'armory-requisitions', 'requisition-q'],
};

const TITLES: Record<CauseKey, string[]> = {
  install: ['Faults up after an install on {device}', 'New install left {device} refusing commands', 'Install pulled back on {device}'],
  calibration: ['Calibration drift on {device}', 'Setting changed without sign-off on {device}', 'Wrong limits loaded into {device}'],
  overload: ['Power draw maxed out on {device}', 'Hold at 95% on {device}', '{device} out of headroom'],
  hardware: ['Coolant pump fault on {device}', 'Power coupling failed on {device}', 'Sensor reading out of range on {device}'],
  upstream: ['{device} stalled waiting on an upstream system', 'Upstream blackout reached {device}', 'Slow supply to {device} from the next deck'],
  comms: ['Transmissions dropping between {device} and relay', '{device} unreachable from deck 4', 'Relay route flapping near {device}'],
  codes: ['Clearance codes expired on {device}', 'Code handshake failing on {device}'],
  unknown: ['Intermittent fault on {device}, cleared', '{device} restarted with no clear reason', 'Brief alarm on {device}'],
};

const FIX: Record<CauseKey, string[]> = {
  install: ['Pulled the install', 'Field fix sent down'],
  calibration: ['Restored the old calibration', 'Restored the previous limits'],
  overload: ['Brought a spare unit online', 'Jettisoned old cargo'],
  hardware: ['Replaced the part', 'Reseated the coupling'],
  upstream: ['Waited for the upstream system', 'Switched to the standby'],
  comms: ['Rerouted transmissions', 'Replaced a relay link'],
  codes: ['Rotated the clearance codes'],
  unknown: ['Cleared on its own', 'Restarted the system'],
};

/** Typical minutes to resolve, by cause. */
const RESOLVE: Record<CauseKey, number> = { install: 70, calibration: 50, overload: 90, hardware: 260, upstream: 120, comms: 80, codes: 45, unknown: 30 };

/** Share of dispatches that become breaches, and that are cancelled, by cause. */
const OUTCOME_MIX: Record<CauseKey, [number, number]> = {
  install: [0.17, 0.22],
  calibration: [0.13, 0.26],
  overload: [0.14, 0.28],
  hardware: [0.19, 0.18],
  upstream: [0.11, 0.34],
  comms: [0.12, 0.3],
  codes: [0.45, 0.05],
  unknown: [0.04, 0.55],
};

/** When in the week each cause tends to land: weights by weekday (Mon first) and by hour. */
function when(cause: CauseKey, r: () => number): [number, number] {
  const weekdays: [number, number][] =
    cause === 'install'
      ? [[0, 6], [1, 14], [2, 15], [3, 16], [4, 8], [5, 1], [6, 1]]
      : cause === 'hardware' || cause === 'comms'
        ? [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 0.9], [6, 0.9]]
        : [[0, 5], [1, 5], [2, 5], [3, 5], [4, 4], [5, 2], [6, 2]];
  const day = weighted(r, weekdays);
  const hours: [number, number][] = Array.from({ length: 24 }, (_, h) => {
    if (cause === 'install') return [h, h >= 13 && h <= 18 ? 9 : h >= 9 && h <= 20 ? 2 : 0.3];
    if (cause === 'overload') return [h, (h >= 8 && h <= 11) || (h >= 18 && h <= 21) ? 6 : 1];
    if (cause === 'codes') return [h, h <= 1 ? 10 : 0.2];
    if (cause === 'hardware' || cause === 'comms') return [h, h >= 1 && h <= 5 ? 2 : 1];
    return [h, h >= 8 && h <= 18 ? 3 : 1];
  });
  return [day, weighted(r, hours)];
}

/* ---------- the dispatches ---------- */

function makeDispatch(r: () => number, systemId: string, cause: CauseKey, at: number, forced?: Outcome): Omit<Dispatch, 'id' | 'repeat'> {
  const device = DEVICES[systemId][Math.floor(r() * DEVICES[systemId].length)];
  const pool = TITLES[cause];
  const [breachShare, cancelledShare] = OUTCOME_MIX[cause];
  const roll = r();
  const outcome: Outcome = forced ?? (roll < breachShare ? 'breach' : roll < breachShare + cancelledShare ? 'cancelled' : 'worked');
  // Time to resolve has come down by about a third across the two years.
  const age = (at - HISTORY_START) / (TODAY - HISTORY_START);
  const factor = outcome === 'breach' ? 1.7 : outcome === 'cancelled' ? 0.3 : 1;
  const resolveMins = Math.max(4, RESOLVE[cause] * factor * (1.2 - 0.38 * age) * Math.exp(gauss(r) * 0.55));
  return {
    title: pool[Math.floor(r() * pool.length)].replace('{device}', device),
    device,
    systemId,
    openedAt: new Date(at).toISOString(),
    at,
    outcome,
    cause,
    fix: outcome === 'cancelled' ? 'Cancelled: no action needed' : FIX[cause][Math.floor(r() * FIX[cause].length)],
    resolveMins: Math.round(resolveMins),
  };
}

function generate(): Dispatch[] {
  const raw: Omit<Dispatch, 'id' | 'repeat'>[] = [];

  for (let w = 0; w < HISTORY_WEEKS; w++) {
    const monday = HISTORY_START + w * WEEK;
    // A slow half-yearly swell, a gentle rise, and the rough month of the spring overhaul.
    const season = 1 + 0.16 * Math.sin((2 * Math.PI * w) / 26) + 0.0025 * w;
    const overhaul = w >= 80 && w <= 84 ? 1.45 : 1;
    for (const system of SYSTEMS) {
      const r = rng(`${system.id}-${w}`);
      const n = Math.max(0, Math.round(BASE[system.id] * season * overhaul * (1 + gauss(r) * 0.16)));
      const mix = Object.entries({ ...CAUSE_MIX, ...SYSTEM_MIX[system.id] }) as [CauseKey, number][];
      for (let i = 0; i < n; i++) {
        const cause = weighted(r, mix);
        const [day, hour] = when(cause, r);
        const at = monday + day * DAY + hour * 3_600_000 + Math.floor(r() * 3_600_000);
        raw.push(makeDispatch(r, system.id, cause, at));
      }
    }
  }

  // The planted patterns, each at its own rate.
  for (const pattern of PATTERNS) {
    for (const chance of chances(pattern, HISTORY_START, TODAY)) {
      const r = rng(`${pattern.id}-${chance}`);
      if (r() >= PATTERN_RATE[pattern.id]) continue;
      const count = pattern.cause === 'codes' ? 2 : 1 + Math.floor(r() * 2);
      for (let i = 0; i < count; i++) {
        const day = Math.floor(r() * pattern.windowDays);
        const at = chance + day * DAY + PATTERN_HOUR[pattern.id] * 3_600_000 + Math.floor(r() * 5_400_000);
        if (at >= TODAY) continue;
        raw.push(makeDispatch(r, pattern.systemId, pattern.cause, at, pattern.cause === 'codes' && i === 0 ? 'breach' : undefined));
      }
    }
  }

  raw.sort((a, b) => a.at - b.at);
  const lastSeen = new Map<string, number>();
  return raw.map((t, i) => {
    const key = `${t.device}:${t.cause}`;
    const before = lastSeen.get(key);
    lastSeen.set(key, t.at);
    return { ...t, id: `DSP-${String(30000 + i * 3 + (i % 3)).padStart(5, '0')}`, repeat: before !== undefined && t.at - before <= 3 * DAY };
  });
}

export const DISPATCHES: Dispatch[] = generate();
