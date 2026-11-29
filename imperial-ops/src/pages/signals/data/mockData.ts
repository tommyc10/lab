/* Mock data: a stream of signals, made up the same way every time. Any minute of the stream
 * can be asked for, past or future, and always comes back the same, which is what lets the
 * page run live and still be rewound. This is the file the real backend replaces (a
 * websocket for the live end, a query for the history). Nothing else knows the data is fake.
 *
 * The signals are modelled on the directives: each directive's sample breaches give the titles and devices
 * of the signals that fit it, and its breach count says how often they arrive. A few signals
 * fit no directive at all. Those are the real faults. */

import { DIRECTIVES } from '../../directives/data/mockData';
import type { Signal, Severity } from '../model/types';

export const MINUTE = 60_000;
/** How much of the stream the page shows. */
export const WINDOW_MINUTES = 60;
export const WINDOW = WINDOW_MINUTES * MINUTE;

const SOURCE_BY_CREW: Record<string, string> = {
  reactor: 'Reactor telemetry',
  tractor: 'Reactor telemetry',
  facilities: 'Droid patrol',
  detention: 'Security net',
  lifesupport: 'Environmental sensors',
  hyperdrive: 'Fleet diagnostics',
  hangar: 'Flight deck sensors',
  holonet: 'HoloNet sensor',
  armory: 'Security net',
};

interface Template {
  directiveId?: string;
  titles: string[];
  device: string;
  crewId: string;
  severity: Severity;
  /** How often it arrives, against the others. */
  weight: number;
  /** When nothing hides it: the share that opens a new breach (the rest fold into one). */
  hailedShare: number;
}

/** Signals that fit a directive: chatter, mostly. A directive with low purity matches real faults too. */
const FROM_DIRECTIVES: Template[] = DIRECTIVES.map((directive) => {
  const sample = directive.related.filter((i) => i.resolution !== 'referred');
  return {
    directiveId: directive.id,
    titles: [...new Set(sample.map((i) => i.title))],
    device: sample[0].device,
    crewId: directive.crewId,
    severity: 'info',
    weight: directive.breachCount,
    hailedShare: Math.max(0.1, 1 - directive.purity),
  };
});

const DIRECTIVE_WEIGHT = FROM_DIRECTIVES.reduce((sum, t) => sum + t.weight, 0);

/** Signals no directive fits: the real faults. Together, about one signal in seven. */
const UNMATCHED: Template[] = (
  [
    ['Reactor containment field fluctuating', 'reactor-core-main', 'reactor', 'critical'],
    ['Detention level AA-23 security door forced', 'aa23-blast-door-1', 'detention', 'critical'],
    ['Life support pressure dropping, deck 14', 'executor-deck14-air', 'lifesupport', 'critical'],
    ['Hangar bay 327 magnetic seal fault', 'hangar-327-magseal', 'hangar', 'warning'],
    ['Hyperdrive coolant leak, ISD Devastator', 'motivator-isd-devastator', 'hyperdrive', 'warning'],
    ['HoloNet relay unreachable, Scarif', 'holonet-relay-scarif', 'holonet', 'warning'],
    ['Tractor beam generator 2 offline', 'tb-generator-02', 'tractor', 'warning'],
    ['Armory deck 5 door held open', 'armory-deck-5-door', 'armory', 'warning'],
  ] as const
).map(([title, device, crewId, severity]) => ({
  titles: [title],
  device,
  crewId,
  severity,
  weight: (DIRECTIVE_WEIGHT * 0.16) / 8,
  hailedShare: 0.45,
}));

const TEMPLATES = [...FROM_DIRECTIVES, ...UNMATCHED];
const TOTAL_WEIGHT = TEMPLATES.reduce((sum, t) => sum + t.weight, 0);

/** A random-number generator that gives the same numbers for the same seed. */
function rng(seed: number) {
  let h = seed >>> 0;
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(r: () => number) {
  let at = r() * TOTAL_WEIGHT;
  for (const template of TEMPLATES) {
    at -= template.weight;
    if (at <= 0) return template;
  }
  return TEMPLATES[0];
}

const cache = new Map<number, Signal[]>();

/** Every signal that arrives in one minute (counted from 1970), oldest first. */
function minuteOfSignals(minute: number): Signal[] {
  const cached = cache.get(minute);
  if (cached) return cached;

  const r = rng(Math.imul(minute, 2654435761));
  // A steady trickle, and now and then a storm: one sensor flapping for a couple of minutes.
  const storming = minute % 17 === 5 || minute % 17 === 6;
  const storm = FROM_DIRECTIVES[(Math.floor(minute / 17) * 7) % FROM_DIRECTIVES.length];
  const count = 7 + Math.floor(r() * 8) + (storming ? 12 : 0);

  const signals = Array.from({ length: count }, (_, i): Signal => {
    const template = storming && i >= count - 12 ? storm : pick(r);
    const index = TEMPLATES.indexOf(template);
    const hailed = r() < template.hailedShare;
    const serial = (minute * 40 + i) % 900_000;
    return {
      id: `SIG-${100_000 + serial}`,
      at: minute * MINUTE + Math.floor(r() * MINUTE),
      title: template.titles[Math.floor(r() * template.titles.length)],
      device: template.device,
      source: SOURCE_BY_CREW[template.crewId],
      severity: hailed && template.severity === 'info' ? 'warning' : template.severity,
      crewId: template.crewId,
      directiveId: template.directiveId,
      fallback: hailed ? 'hailed' : 'folded',
      // Folded signals share a breach with the others like them from the same 20 minutes.
      breachId: hailed ? `BRC-${60_000 + (serial % 9_000)}` : `BRC-${50_000 + ((index * 97 + Math.floor(minute / 20) * 13) % 9_000)}`,
    };
  }).sort((a, b) => a.at - b.at);

  cache.set(minute, signals);
  if (cache.size > 400) cache.delete(cache.keys().next().value!);
  return signals;
}

/** Every signal that arrived after `from` and up to `to`, oldest first. */
export function signalsBetween(from: number, to: number): Signal[] {
  const out: Signal[] = [];
  for (let minute = Math.floor(from / MINUTE); minute <= Math.floor(to / MINUTE); minute++) {
    for (const signal of minuteOfSignals(minute)) if (signal.at > from && signal.at <= to) out.push(signal);
  }
  return out;
}
