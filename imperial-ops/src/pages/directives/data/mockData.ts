/* Mock data: 20 directives, 9 crews and 5 divisions, generated the same way every time.
 * This is the file the real backend replaces. Nothing else in the app knows the data is fake. */

import { NOW } from '../../../lib/clock';
import type {
  Crew,
  RecordEntry,
  Condition,
  BreachDetail,
  BreachEvent,
  RelatedBreach,
  Resolution,
  Directive,
  Division,
} from '../model/types';
import { weekendFrom } from '../model/window';

export const CURRENT_USER = 'Admiral Piett';

export const CREWS: Crew[] = [
  { id: 'reactor', name: 'Reactor Core', unit: 'Death Star', divisionId: 'power' },
  { id: 'tractor', name: 'Tractor Beam Ops', unit: 'Death Star', divisionId: 'power' },
  { id: 'facilities', name: 'Facilities', unit: 'Death Star', divisionId: 'station' },
  { id: 'detention', name: 'Detention Block AA-23', unit: 'Death Star', divisionId: 'security' },
  { id: 'lifesupport', name: 'Life Support', unit: 'Executor', divisionId: 'station' },
  { id: 'hyperdrive', name: 'Hyperdrive Refit', unit: 'Imperial Navy', divisionId: 'power' },
  { id: 'hangar', name: 'TIE Hangar Ops', unit: 'Imperial Navy', divisionId: 'flight' },
  { id: 'holonet', name: 'HoloNet Comms', unit: 'ISB', divisionId: 'comms' },
  { id: 'armory', name: 'Armory & Logistics', unit: 'Stormtrooper Corps', divisionId: 'security' },
];

/** Look up a group by its id. */
export const crewById = (id: string) => CREWS.find((g) => g.id === id)!;

export const DIVISIONS: Division[] = [
  { id: 'power', name: 'Power & Propulsion' },
  { id: 'station', name: 'Station Systems' },
  { id: 'security', name: 'Security' },
  { id: 'flight', name: 'Flight Operations' },
  { id: 'comms', name: 'Communications' },
];

/** Look up a division by its id. */
export const divisionById = (id: string) => DIVISIONS.find((s) => s.id === id)!;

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

function weekly(seed: string, total: number, shape: 'flat' | 'rising' | 'falling' | 'stopped' = 'flat') {
  const r = rng(seed + 'w');
  const base = total / 12;
  return Array.from({ length: 12 }, (_, i) => {
    let m = 1;
    if (shape === 'rising') m = 0.55 + i * 0.08;
    if (shape === 'falling') m = 1.5 - i * 0.09;
    if (shape === 'stopped') m = i < 8 ? 1.3 : 0.1;
    return Math.max(0, Math.round(base * m * (0.7 + r() * 0.6)));
  });
}

function daysAgo(d: number, h = 9) {
  const t = new Date(NOW);
  t.setUTCDate(t.getUTCDate() - d);
  t.setUTCHours(h, (d * 17) % 60, 0, 0);
  return t.toISOString();
}

let incSeq = 40210;
function related(
  seed: string,
  device: string,
  titles: string[],
  purity: number,
  referred: { title: string; device?: string; daysAgo: number }[] = [],
): RelatedBreach[] {
  const r = rng(seed + 'r');
  const out: RelatedBreach[] = referred.map((e) => ({
    id: `BRC-${incSeq++}`,
    title: e.title,
    device: e.device ?? device,
    openedAt: daysAgo(e.daysAgo, 3),
    resolution: 'referred' as Resolution,
    minutesOpen: 180 + Math.round(r() * 600),
  }));
  const chatter: Resolution[] = ['auto-cleared', 'auto-cleared', 'closed-no-action', 'duplicate'];
  for (let i = 0; i < 9 - referred.length; i++) {
    const worked = r() > purity + 0.04;
    out.push({
      id: `BRC-${incSeq++}`,
      title: titles[i % titles.length],
      device,
      openedAt: daysAgo(Math.round(1 + i * 7 + r() * 5), Math.round(r() * 23)),
      resolution: worked ? 'worked' : chatter[Math.floor(r() * chatter.length)],
      minutesOpen: worked ? 40 + Math.round(r() * 90) : 1 + Math.round(r() * 14),
    });
  }
  return out.sort((a, b) => b.openedAt.localeCompare(a.openedAt));
}

const sys = (detail: string, d: number, text: string): RecordEntry => ({
  at: daysAgo(d, 6),
  actor: detail,
  action: 'petitioned',
  reason: text,
});

/* ---------- directives ---------- */

const hoursFrom = (iso: string, h: number) => new Date(new Date(iso).getTime() + h * 3_600_000).toISOString();

/** Turned on for a while (see model/window.ts): running, waiting for the weekend, and one that ended. */
const DRILLS = { start: daysAgo(1, 8), end: hoursFrom(daysAgo(1, 8), 72) };
const HULL_WASH = weekendFrom(NOW);
const REFIT = { start: daysAgo(12, 6), end: hoursFrom(daysAgo(12, 6), 72) };

/** Notes that what a directive matches isn't chatter. Each directive carries on as it is. */
const HOTH = 'Heartbeat loss in the Hoth system came right before we found the rebel base. Keep these paging.';
const TURBOLIFT = 'Two of these on deck 5 were a real jam with people inside. The first signal still reaches Facilities, so the directive stays, but read them.';

export const DIRECTIVES: Directive[] = [
  {
    id: 'DIR-0412',
    name: 'Tractor beam coupling heat, sub-threshold flaps',
    status: 'active',
    crewId: 'tractor',
    confidence: 0.93,
    purity: 0.98,
    breachCount: 214,
    source: 'probe-droid',
    sourceDetail: 'Probe droid v4.2',
    createdAt: daysAgo(96),
    updatedAt: daysAgo(61),
    evidence: {
      summary:
        'Coupling temperature crosses the 70°C warning line at every watch change while reactor load rebalances. 98% of these signals clear on their own within 90 seconds.',
      conditions: [
        { field: 'device', op: 'matches', value: 'tb-coupling-*' },
        { field: 'metric.coupling_temp_c', op: '<', value: '72' },
        { field: 'signal.duration', op: '<', value: '90s' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0412', 214),
      medianClear: '74 s',
      recurrence: 'Every ~8 h, at watch change',
      referrals: 0,
    },
    related: related('0412', 'tb-coupling-07', [
      'Tractor beam coupling 7 temperature warning',
      'Coupling terminal heat above 70°C, generator 3',
      'Tractor beam power coupling thermal flap',
    ], 0.98),
    record: [
      sys('Probe droid v4.2', 96, 'Cluster of 61 signals with identical device prefix and sub-threshold metric; 100% auto-cleared.'),
      { at: daysAgo(61), actor: 'Grand Moff Tarkin', action: 'sanctioned', reason: 'Reviewed 30 samples. All cleared during shift rebalancing; the generator crews confirm this is expected behaviour.' },
    ],
  },
  {
    id: 'DIR-0419',
    name: 'Thermal exhaust port proximity sensor, Sector 7G',
    status: 'petitioned',
    crewId: 'reactor',
    confidence: 0.41,
    purity: 0.87,
    breachCount: 38,
    source: 'tactical-droid',
    sourceDetail: 'Tactical droid 2.9',
    createdAt: daysAgo(4),
    updatedAt: daysAgo(4),
    evidence: {
      summary:
        'Proximity sensor on the two-metre exhaust port fires when refit droids pass the shaft. Most signals close without action, but one matched breach was a real hostile approach.',
      conditions: [
        { field: 'device', op: '=', value: 'exhaust-port-7g-prox' },
        { field: 'signal.object_size_m', op: '<', value: '3.0' },
        { field: 'threat', op: '>=', value: 'T3' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0419', 38, 'rising'),
      medianClear: '6 min',
      recurrence: 'Irregular, clusters during droid sweeps',
      referrals: 1,
    },
    related: related('0419', 'exhaust-port-7g-prox', [
      'Exhaust port proximity trip, droid sweep',
      'Small object detected near thermal exhaust shaft',
      'Proximity sensor 7G intermittent',
    ], 0.87, [{ title: 'Single-seat fighter in trench approaching exhaust port', daysAgo: 9 }]),
    record: [sys('Tactical droid 2.9', 4, 'Correlated 38 low-severity proximity signals with droid refit schedule (r = 0.71).')],
  },
  {
    id: 'DIR-0388',
    name: 'Turbolift 3 door obstruction duplicates',
    status: 'active',
    crewId: 'facilities',
    confidence: 0.88,
    purity: 0.95,
    breachCount: 167,
    source: 'echo-scanner',
    sourceDetail: 'Echo scanner 1.6',
    createdAt: daysAgo(140),
    updatedAt: daysAgo(118),
    evidence: {
      summary:
        'Each obstruction raises one signal per deck sensor. The detector keeps the first and silences the other 3 to 11 copies raised within 5 minutes.',
      conditions: [
        { field: 'device', op: 'matches', value: 'turbolift-03-*' },
        { field: 'short_description', op: 'contains', value: 'door obstruction' },
        { field: 'dedupe.window', op: '=', value: '5m' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0388', 167),
      medianClear: '3 min',
      recurrence: 'Bursts of 4–12 signals',
      referrals: 0,
    },
    related: related('0388', 'turbolift-03-deck-12', [
      'Turbolift 3 door obstruction, deck 12',
      'Turbolift 3 door sensor blocked',
      'Turbolift 3 door obstruction, deck 14',
    ], 0.95),
    record: [
      sys('Echo scanner 1.6', 140, 'Detected identical signal payloads from 12 deck sensors within 5 minute windows.'),
      { at: daysAgo(118), actor: 'Moff Jerjerrod', action: 'sanctioned', reason: 'Duplicates only. The first signal still reaches Facilities, which is what we need.' },
      { at: daysAgo(5, 16), actor: 'Grand Moff Tarkin', action: 'flagged', reason: TURBOLIFT },
    ],
    flag: { note: TURBOLIFT, by: 'Grand Moff Tarkin', at: daysAgo(5, 16) },
  },
  {
    id: 'DIR-0430',
    name: 'Trash compactor 3263827 hydraulic pressure warnings',
    status: 'petitioned',
    crewId: 'facilities',
    confidence: 0.72,
    purity: 0.91,
    breachCount: 52,
    source: 'probe-droid',
    sourceDetail: 'Probe droid v4.2',
    createdAt: daysAgo(6),
    updatedAt: daysAgo(6),
    evidence: {
      summary:
        'Hydraulic pressure warnings fire on every compaction cycle. Most close without action, but the compactor was once engaged with occupants inside.',
      conditions: [
        { field: 'device', op: '=', value: 'compactor-3263827' },
        { field: 'metric.hydraulic_bar', op: 'between', value: '180–220' },
        { field: 'signal.type', op: '=', value: 'pressure_warning' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0430', 52),
      medianClear: '4 min',
      recurrence: 'Each compaction cycle',
      referrals: 1,
    },
    related: related('0430', 'compactor-3263827', [
      'Compactor 3263827 hydraulic pressure warning',
      'Detention level compactor cycle pressure high',
      'Compactor wall hydraulic variance',
    ], 0.91, [{ title: 'Compactor walls engaged with life forms detected inside', daysAgo: 22 }]),
    record: [sys('Probe droid v4.2', 6, 'Periodic pressure warnings aligned to compaction schedule (period 2 h 10 m).')],
  },
  {
    id: 'DIR-0401',
    name: 'Hyperdrive motivator calibration drift under 0.3%',
    status: 'active',
    crewId: 'hyperdrive',
    confidence: 0.9,
    purity: 0.97,
    breachCount: 131,
    source: 'probe-droid',
    sourceDetail: 'Probe droid v4.1',
    createdAt: daysAgo(180),
    updatedAt: daysAgo(150),
    evidence: {
      summary:
        'Motivators drift slightly after every jump and recalibrate automatically at the next sublight cycle. Drift under 0.3% has never needed a technician.',
      conditions: [
        { field: 'device.class', op: '=', value: 'hyperdrive-motivator' },
        { field: 'metric.calibration_drift_pct', op: '<', value: '0.3' },
        { field: 'fleet', op: 'in', value: 'Death Squadron' },
      ],
      window: 'Rolling 180 days',
      weekly: weekly('0401', 131),
      medianClear: '11 min',
      recurrence: 'After each hyperspace jump',
      referrals: 0,
    },
    related: related('0401', 'motivator-isd-avenger', [
      'Hyperdrive motivator calibration drift, Avenger',
      'Motivator drift 0.2%, Stalker',
      'Post-jump calibration variance, Devastator',
    ], 0.97),
    record: [
      sys('Probe droid v4.1', 180, 'Drift signals below 0.3% auto-recalibrated in 131 of 131 cases.'),
      { at: daysAgo(150), actor: 'Admiral Ozzel', action: 'sanctioned', reason: 'Engineering confirms self-recalibration. Threshold kept conservative at 0.3%.' },
    ],
  },
  {
    id: 'DIR-0433',
    name: 'Hyperdrive fault codes on impounded YT-1300 freighter',
    status: 'petitioned',
    crewId: 'hyperdrive',
    confidence: 0.38,
    purity: 0.8,
    breachCount: 15,
    source: 'officer',
    sourceDetail: 'Suggested by Lt. Tanbris',
    createdAt: daysAgo(2),
    updatedAt: daysAgo(2),
    evidence: {
      summary:
        'An impounded Corellian freighter in Docking Bay 327 raises hyperdrive fault codes constantly. The officer wants them muted, but the ship left the bay once without clearance.',
      conditions: [
        { field: 'device', op: '=', value: 'impound-db327-yt1300' },
        { field: 'signal.code', op: 'in', value: 'HD-17, HD-22, HD-40' },
      ],
      window: 'Rolling 30 days',
      weekly: weekly('0433', 15, 'rising'),
      medianClear: '22 min',
      recurrence: 'Irregular',
      referrals: 1,
    },
    related: related('0433', 'impound-db327-yt1300', [
      'YT-1300 hyperdrive fault HD-22',
      'Impounded freighter motivator fault',
      'Docking Bay 327 hyperdrive code HD-17',
    ], 0.8, [{ title: 'Impounded freighter departed Docking Bay 327 without clearance', daysAgo: 12 }]),
    record: [sys('Lt. Tanbris', 2, 'This freighter is a heap. It throws a fault every few hours and we are not going to fix it.')],
  },
  {
    id: 'DIR-0376',
    name: 'TIE ion engine pre-flight timeout during cold start',
    status: 'active',
    crewId: 'hangar',
    confidence: 0.85,
    purity: 0.94,
    breachCount: 289,
    source: 'probe-droid',
    sourceDetail: 'Probe droid v4.0',
    createdAt: daysAgo(210),
    updatedAt: daysAgo(34),
    evidence: {
      summary:
        'Twin ion engines on cold hangar decks exceed the 40 s pre-flight check. The check passes on retry in nearly all cases.',
      conditions: [
        { field: 'device.class', op: '=', value: 'tie-ln-ion-engine' },
        { field: 'check', op: '=', value: 'preflight' },
        { field: 'hangar.temp_c', op: '<', value: '-10' },
        { field: 'retry.result', op: '=', value: 'pass' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0376', 289, 'falling'),
      medianClear: '52 s',
      recurrence: 'Morning launch windows',
      referrals: 0,
    },
    related: related('0376', 'tie-ln-hangar-4', [
      'TIE/ln pre-flight check timeout, Hangar 4',
      'Ion engine warm-up exceeded 40 s',
      'Pre-flight timeout, Black Squadron',
    ], 0.94),
    record: [
      sys('Probe droid v4.0', 210, 'Pre-flight timeouts cluster below −10°C and pass on retry.'),
      { at: daysAgo(190), actor: 'General Veers', action: 'sanctioned', reason: 'Retry pass is the ground truth. Launch crews still see the retry result.' },
      { at: daysAgo(40), actor: 'Captain Needa', action: 'rescinded', reason: 'Checking whether the new engine firmware removes the timeouts entirely.' },
      { at: daysAgo(34), actor: 'Captain Needa', action: 'enforced', reason: 'Firmware did not change timeout behaviour. Reactivating.' },
    ],
  },
  {
    id: 'DIR-0395',
    name: 'TIE Advanced x1 telemetry gaps in hyperspace',
    status: 'inactive',
    crewId: 'hangar',
    confidence: 0.64,
    purity: 0.83,
    breachCount: 44,
    source: 'tactical-droid',
    sourceDetail: 'Tactical droid 2.7',
    createdAt: daysAgo(120),
    updatedAt: daysAgo(58),
    evidence: {
      summary:
        'Telemetry drops while the prototype fighter is in hyperspace. The directive was active until it masked a real telemetry loss during the Yavin engagement.',
      conditions: [
        { field: 'device', op: '=', value: 'tie-adv-x1-001' },
        { field: 'signal.type', op: '=', value: 'telemetry_gap' },
        { field: 'nav.state', op: '=', value: 'hyperspace' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0395', 44, 'stopped'),
      medianClear: '9 min',
      recurrence: 'During jumps',
      referrals: 1,
    },
    related: related('0395', 'tie-adv-x1-001', [
      'TIE Advanced telemetry gap',
      'x1 prototype telemetry lost in transit',
      'Telemetry heartbeat missed, x1',
    ], 0.83, [{ title: 'TIE Advanced x1 spinning away from battle station, no telemetry', daysAgo: 58 }]),
    record: [
      sys('Tactical droid 2.7', 120, 'Telemetry gaps correlate with hyperspace state (r = 0.88).'),
      { at: daysAgo(101), actor: 'Director Krennic', action: 'sanctioned', reason: 'Gaps line up with jumps. Silencing to reduce chatter for the flight deck.' },
      { at: daysAgo(58), actor: 'Admiral Piett', action: 'rescinded', reason: 'Masked a real telemetry loss during the Yavin engagement. Not safe while the pilot flies solo.' },
    ],
  },
  {
    id: 'DIR-0421',
    name: 'Cell 2187 door sensor false-open',
    status: 'petitioned',
    crewId: 'detention',
    confidence: 0.58,
    purity: 0.89,
    breachCount: 27,
    source: 'echo-scanner',
    sourceDetail: 'Echo scanner 1.6',
    createdAt: daysAgo(3),
    updatedAt: daysAgo(3),
    evidence: {
      summary:
        'The door sensor on cell 2187 reports open during guard rotations. The detector crews them as duplicates, but one signal came from an unauthorised prisoner transfer.',
      conditions: [
        { field: 'device', op: '=', value: 'aa23-cell-2187-door' },
        { field: 'signal.state', op: '=', value: 'open' },
        { field: 'guard.rotation', op: '=', value: 'true' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0421', 27),
      medianClear: '2 min',
      recurrence: 'Guard rotations',
      referrals: 1,
    },
    related: related('0421', 'aa23-cell-2187-door', [
      'Cell 2187 door reports open',
      'Detention AA-23 door sensor state mismatch',
      'Cell door telemetry flap, 2187',
    ], 0.89, [{ title: 'Prisoner transfer from Cell Block 1138, not on manifest', daysAgo: 15 }]),
    record: [sys('Echo scanner 1.6', 3, 'Door-open signals repeating within guard rotation windows.')],
  },
  {
    id: 'DIR-0360',
    name: 'Detention block CO2 scrubber cycling',
    status: 'active',
    crewId: 'detention',
    confidence: 0.91,
    purity: 0.99,
    breachCount: 402,
    source: 'probe-droid',
    sourceDetail: 'Probe droid v4.0',
    createdAt: daysAgo(260),
    updatedAt: daysAgo(240),
    evidence: {
      summary: 'Scrubbers cycle every 20 minutes and log a transient CO2 bump. Levels always stay far below the safety threshold.',
      conditions: [
        { field: 'device.class', op: '=', value: 'co2-scrubber' },
        { field: 'location', op: 'matches', value: 'AA-23/*' },
        { field: 'metric.co2_ppm', op: '<', value: '1800' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0360', 402),
      medianClear: '40 s',
      recurrence: 'Every 20 min',
      referrals: 0,
    },
    related: related('0360', 'aa23-scrubber-2', [
      'CO2 scrubber cycle spike, AA-23',
      'Scrubber 2 transient ppm rise',
      'Detention scrubber cycle signal',
    ], 0.99),
    record: [
      sys('Probe droid v4.0', 260, 'Periodic CO2 signal every 20 min, peak 1,410 ppm.'),
      { at: daysAgo(240), actor: 'Grand Moff Tarkin', action: 'sanctioned', reason: 'Well under the 5,000 ppm limit. Pure chatter for the detention crew.' },
    ],
  },
  {
    id: 'DIR-0409',
    name: 'HoloNet relay packet loss, Outer Rim, under 2 min',
    status: 'active',
    crewId: 'holonet',
    confidence: 0.87,
    purity: 0.96,
    breachCount: 356,
    source: 'tactical-droid',
    sourceDetail: 'Tactical droid 2.9',
    createdAt: daysAgo(88),
    updatedAt: daysAgo(80),
    evidence: {
      summary: 'Outer Rim relays lose packets briefly during ion storms. Losses under 2 minutes recover without intervention.',
      conditions: [
        { field: 'device.region', op: '=', value: 'Outer Rim' },
        { field: 'metric.packet_loss_pct', op: '>', value: '5' },
        { field: 'signal.duration', op: '<', value: '2m' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0409', 356),
      medianClear: '68 s',
      recurrence: 'Ion storm season',
      referrals: 0,
    },
    related: related('0409', 'holonet-relay-ord-mantell', [
      'HoloNet relay packet loss, Ord Mantell',
      'Relay 44-B brief packet loss',
      'Outer Rim relay degraded, under 2 min',
    ], 0.96),
    record: [
      sys('Tactical droid 2.9', 88, 'Packet loss events correlate with ion storm telemetry (r = 0.83).'),
      { at: daysAgo(80), actor: 'Director Krennic', action: 'sanctioned', reason: 'Short blackouts only. Anything past 2 minutes still pages ISB.' },
    ],
  },
  {
    id: 'DIR-0426',
    name: 'Comlink encryption key rotation retries',
    status: 'petitioned',
    crewId: 'holonet',
    confidence: 0.79,
    purity: 0.97,
    breachCount: 88,
    source: 'probe-droid',
    sourceDetail: 'Probe droid v4.2',
    createdAt: daysAgo(5),
    updatedAt: daysAgo(5),
    evidence: {
      summary: 'Key rotation retries once on 3% of comlinks and succeeds on the second attempt. Only the first attempt raises a signal.',
      conditions: [
        { field: 'job', op: '=', value: 'comlink-key-rotation' },
        { field: 'attempt', op: '=', value: '1' },
        { field: 'next_attempt.result', op: '=', value: 'success' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0426', 88),
      medianClear: '3 min',
      recurrence: 'Nightly rotation job',
      referrals: 0,
    },
    related: related('0426', 'isb-keyrotation', [
      'Comlink key rotation failed, attempt 1',
      'Encryption rotation retry, sector 9',
      'Key rotation job partial failure',
    ], 0.97),
    record: [sys('Probe droid v4.2', 5, 'First-attempt failures followed by success within 3 minutes in 85 of 88 cases.')],
  },
  {
    id: 'DIR-0380',
    name: 'Probe droid heartbeat loss, Hoth system',
    status: 'inactive',
    crewId: 'holonet',
    confidence: 0.52,
    purity: 0.71,
    breachCount: 19,
    source: 'probe-droid',
    sourceDetail: 'Probe droid v4.1',
    createdAt: daysAgo(74),
    updatedAt: daysAgo(70),
    evidence: {
      summary: 'Probe droids in the Hoth system drop their heartbeat in extreme cold. One heartbeat loss came from a droid that found the rebel base and self-destructed.',
      conditions: [
        { field: 'device.class', op: '=', value: 'viper-probe-droid' },
        { field: 'location.system', op: '=', value: 'Hoth' },
        { field: 'signal.type', op: '=', value: 'heartbeat_lost' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0380', 19, 'stopped'),
      medianClear: '31 min',
      recurrence: 'Night cycles',
      referrals: 1,
    },
    related: related('0380', 'viper-probe-hoth', [
      'Probe droid heartbeat lost, Hoth',
      'Viper droid signal loss, northern ice field',
      'Probe heartbeat timeout',
    ], 0.71, [{ title: 'Probe droid self-destructed after transmitting base coordinates', daysAgo: 71 }]),
    record: [
      sys('Probe droid v4.1', 74, 'Heartbeat losses in sub-zero night cycles, 13 of 19 recovered.'),
      { at: daysAgo(70), actor: 'Captain Needa', action: 'denied', reason: 'Signal loss preceded confirmation of the rebel base on Hoth. This is not chatter.' },
      { at: daysAgo(69, 11), actor: 'Captain Needa', action: 'flagged', reason: HOTH },
    ],
    flag: { note: HOTH, by: 'Captain Needa', at: daysAgo(69, 11) },
  },
  {
    id: 'DIR-0415',
    name: 'E-11 blaster inventory count mismatch after drills',
    status: 'active',
    crewId: 'armory',
    confidence: 0.82,
    purity: 0.92,
    breachCount: 73,
    source: 'officer',
    sourceDetail: 'Suggested by Sgt. Kreel',
    createdAt: daysAgo(66),
    updatedAt: DRILLS.start,
    evidence: {
      summary: 'Inventory scans run during drills count rifles still in the field. The count reconciles once the drill ends.',
      conditions: [
        { field: 'device.class', op: '=', value: 'armory-inventory' },
        { field: 'item', op: '=', value: 'E-11' },
        { field: 'drill.active', op: '=', value: 'true' },
        { field: 'variance', op: '<=', value: '12' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0415', 73),
      medianClear: '1 h 40 m',
      recurrence: 'Drill schedule',
      referrals: 0,
    },
    related: related('0415', 'armory-deck-5', [
      'E-11 count mismatch, armory deck 5',
      'Blaster inventory variance during drill',
      'Rifle count off by 8, deck 5',
    ], 0.92),
    record: [
      sys('Sgt. Kreel', 66, 'We raise this every drill and it always reconciles.'),
      { at: daysAgo(60), actor: 'General Veers', action: 'sanctioned', reason: 'Variance cap of 12 keeps real losses visible. Sanctioned for drill windows only.' },
      { at: daysAgo(38, 18), actor: 'General Veers', action: 'rescinded', reason: 'Drills are done for the quarter. Count mismatches should page the armoury again.' },
      { at: DRILLS.start, actor: 'General Veers', action: 'enforced', reason: 'Live-fire drills on decks 9 to 12 until Wednesday morning. Counts reconcile once they end.', window: DRILLS },
    ],
    window: DRILLS,
  },
  {
    id: 'DIR-0428',
    name: 'Stormtrooper armour fitting dispatch duplicates',
    status: 'petitioned',
    crewId: 'armory',
    confidence: 0.95,
    purity: 0.99,
    breachCount: 121,
    source: 'echo-scanner',
    sourceDetail: 'Echo scanner 1.6',
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
    evidence: {
      summary: 'The fitting kiosk files a new dispatch every time a trooper retries the scan. All copies after the first are identical.',
      conditions: [
        { field: 'device', op: '=', value: 'armour-fitting-kiosk' },
        { field: 'caller', op: '=', value: 'same as open dispatch' },
        { field: 'dedupe.window', op: '=', value: '30m' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0428', 121, 'rising'),
      medianClear: '0 s (duplicate)',
      recurrence: 'Recruitment intake',
      referrals: 0,
    },
    related: related('0428', 'armour-fitting-kiosk', [
      'Armour fitting request, TK-421',
      'Armour fitting request, TK-421 (retry)',
      'Helmet sizing dispatch, FN-2187',
    ], 0.99),
    record: [sys('Echo scanner 1.6', 1, 'Identical caller and payload within 30 minutes in 120 of 121 cases.')],
  },
  {
    id: 'DIR-0366',
    name: 'Reactor coolant flow jitter at 40–60% output',
    status: 'active',
    crewId: 'reactor',
    confidence: 0.89,
    purity: 0.93,
    breachCount: 198,
    source: 'probe-droid',
    sourceDetail: 'Probe droid v4.0',
    createdAt: daysAgo(230),
    updatedAt: daysAgo(12),
    evidence: {
      summary: 'Coolant flow jitters in the mid-output band as pumps hand over. Flow never leaves the safe envelope.',
      conditions: [
        { field: 'device.class', op: '=', value: 'reactor-coolant-pump' },
        { field: 'reactor.output_pct', op: 'between', value: '40–60' },
        { field: 'metric.flow_variance', op: '<', value: '4%' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0366', 198),
      medianClear: '2 min',
      recurrence: 'Output transitions',
      referrals: 0,
    },
    related: related('0366', 'coolant-pump-bank-a', [
      'Coolant flow variance, pump bank A',
      'Reactor coolant jitter at 52% output',
      'Pump handover flow signal',
    ], 0.93),
    record: [
      sys('Probe droid v4.0', 230, 'Flow variance signals concentrated between 40 and 60% output.'),
      { at: daysAgo(210), actor: 'Grand Moff Tarkin', action: 'sanctioned', reason: 'Reactor engineering signed off. Variance cap keeps real flow loss visible.' },
      { at: daysAgo(14), actor: 'Moff Jerjerrod', action: 'rescinded', reason: 'Pausing during the superlaser firing test so engineering sees everything.' },
      { at: daysAgo(12), actor: 'Moff Jerjerrod', action: 'enforced', reason: 'Test complete, no anomalies. Restoring silencing.' },
    ],
  },
  {
    id: 'DIR-0435',
    name: 'Superlaser pre-charge sequence warnings',
    status: 'petitioned',
    crewId: 'reactor',
    confidence: 0.47,
    purity: 0.76,
    breachCount: 11,
    source: 'tactical-droid',
    sourceDetail: 'Tactical droid 2.9',
    createdAt: daysAgo(0),
    updatedAt: daysAgo(0),
    evidence: {
      summary: 'Pre-charge warnings appear on every firing sequence. The sample is small and a quarter of the breaches were worked by technicians.',
      conditions: [
        { field: 'device', op: 'matches', value: 'superlaser-tributary-*' },
        { field: 'sequence', op: '=', value: 'pre-charge' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0435', 11, 'rising'),
      medianClear: '14 min',
      recurrence: 'Firing sequences',
      referrals: 0,
    },
    related: related('0435', 'superlaser-tributary-4', [
      'Tributary beam 4 pre-charge warning',
      'Superlaser focus lens pre-charge variance',
      'Pre-charge sequence signal, primary',
    ], 0.76),
    record: [sys('Tactical droid 2.9', 0, 'Warnings co-occur with every firing sequence start (11 of 11).')],
  },
  {
    id: 'DIR-0371',
    name: 'Executor bridge viewport condensation alarms',
    status: 'inactive',
    crewId: 'lifesupport',
    confidence: 0.77,
    purity: 0.95,
    breachCount: 64,
    source: 'probe-droid',
    sourceDetail: 'Probe droid v4.1',
    createdAt: daysAgo(160),
    updatedAt: daysAgo(90),
    evidence: {
      summary: 'Condensation formed on the bridge viewport while the Executor held orbit over Hoth. The pattern stopped when the fleet left the system.',
      conditions: [
        { field: 'device', op: '=', value: 'executor-bridge-viewport' },
        { field: 'signal.type', op: '=', value: 'condensation' },
      ],
      window: 'Rolling 180 days',
      weekly: weekly('0371', 64, 'stopped'),
      medianClear: '18 min',
      recurrence: 'Planetary orbit, cold worlds',
      referrals: 0,
    },
    related: related('0371', 'executor-bridge-viewport', [
      'Bridge viewport condensation alarm',
      'Viewport humidity sensor, bridge',
      'Condensation on forward viewport',
    ], 0.95),
    record: [
      sys('Probe droid v4.1', 160, 'Condensation alarms during Hoth orbit, all cleared by environmental systems.'),
      { at: daysAgo(150), actor: 'Admiral Ozzel', action: 'sanctioned', reason: 'Environmental systems clear these automatically.' },
      { at: daysAgo(90), actor: 'Admiral Piett', action: 'rescinded', reason: 'Executor left Hoth orbit. The pattern no longer occurs and the directive should not linger.' },
      { at: daysAgo(0, 10), actor: 'Captain Needa', action: 'enforced', reason: 'Hull wash in the Hoth system over the weekend. The viewports fog every time.', window: HULL_WASH },
    ],
    window: HULL_WASH,
  },
  {
    id: 'DIR-0424',
    name: 'Deck 12 CO2 warnings during watch change',
    status: 'petitioned',
    crewId: 'lifesupport',
    confidence: 0.84,
    purity: 0.96,
    breachCount: 97,
    source: 'probe-droid',
    sourceDetail: 'Probe droid v4.2',
    createdAt: daysAgo(3),
    updatedAt: daysAgo(3),
    evidence: {
      summary: 'Crew density on deck 12 doubles for 15 minutes at watch change and CO2 briefly crosses the warning line.',
      conditions: [
        { field: 'device', op: '=', value: 'executor-deck12-air' },
        { field: 'metric.co2_ppm', op: '<', value: '2000' },
        { field: 'crew.shift_change', op: '=', value: 'true' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0424', 97),
      medianClear: '12 min',
      recurrence: 'Every 8 h, at watch change',
      referrals: 0,
    },
    related: related('0424', 'executor-deck12-air', [
      'Deck 12 CO2 warning, watch change',
      'Air quality signal, Executor deck 12',
      'CO2 above 1,500 ppm, deck 12',
    ], 0.96),
    record: [sys('Probe droid v4.2', 3, 'CO2 warnings aligned to watch change in 93 of 97 cases.')],
  },
  {
    id: 'DIR-0392',
    name: 'MSE-6 mouse droid collision signals',
    status: 'inactive',
    crewId: 'facilities',
    confidence: 0.69,
    purity: 0.9,
    breachCount: 58,
    source: 'officer',
    sourceDetail: 'Suggested by TK-421',
    createdAt: daysAgo(130),
    updatedAt: daysAgo(44),
    evidence: {
      summary: 'Mouse droids collided with boots in corridors and raised signals. Pathing firmware v2.1 fixed the root cause.',
      conditions: [
        { field: 'device.class', op: '=', value: 'mse-6' },
        { field: 'signal.type', op: '=', value: 'collision' },
      ],
      window: 'Rolling 90 days',
      weekly: weekly('0392', 58, 'stopped'),
      medianClear: '1 min',
      recurrence: 'Busy corridors',
      referrals: 0,
    },
    related: related('0392', 'mse-6-corridor', [
      'MSE-6 collision signal, corridor 9',
      'Mouse droid bumped, level 5',
      'Droid collision report',
    ], 0.9),
    record: [
      sys('TK-421', 130, 'These droids hit everyone. Please mute.'),
      { at: daysAgo(122), actor: 'Moff Jerjerrod', action: 'sanctioned', reason: 'Harmless collisions. Silence until firmware lands.' },
      { at: daysAgo(44), actor: 'Moff Jerjerrod', action: 'rescinded', reason: 'Pathing firmware v2.1 fixed the root cause. Directive no longer matches anything.' },
      { at: REFIT.start, actor: 'Moff Jerjerrod', action: 'enforced', reason: 'Hangar refit on deck 12. Droids are rerouted through the bays for three days.', window: REFIT },
      { at: REFIT.end, actor: 'Fleet computer', action: 'rescinded', reason: 'Its window ended.' },
    ],
  },
];

/* ---------- every breach a directive matched ----------
 * `related` is a small sample. This expands it to the directive's full breachCount,
 * in the sample's style. The real app fetches this from the server, page by page. */

export function allBreaches(directive: Directive): RelatedBreach[] {
  const r = rng(directive.id + 'all');
  const like = directive.related.filter((i) => i.resolution !== 'referred');
  const chatter: Resolution[] = ['auto-cleared', 'auto-cleared', 'closed-no-action', 'duplicate'];
  const rest = Array.from({ length: directive.breachCount - directive.related.length }, (_, i): RelatedBreach => {
    const worked = r() > directive.purity;
    return {
      id: `BRC-${50000 + Number(directive.id.slice(4)) * 100 + i}`,
      title: like[i % like.length].title,
      device: like[i % like.length].device,
      openedAt: daysAgo(Math.floor(r() * 90), Math.floor(r() * 24)),
      resolution: worked ? 'worked' : chatter[Math.floor(r() * chatter.length)],
      minutesOpen: worked ? 40 + Math.round(r() * 90) : 1 + Math.round(r() * 14),
    };
  });
  // Referred first: a real breach the directive would hide mustn't be pages down. Then the newest.
  const real = (i: RelatedBreach) => Number(i.resolution === 'referred');
  return [...directive.related, ...rest].sort((a, b) => real(b) - real(a) || b.openedAt.localeCompare(a.openedAt));
}

/* ---------- one breach, opened ----------
 * The timeline, the close note and the values the directive matched on, made up from the
 * breach's row. The real app fetches this from the server when a breach is opened. */

const OFFICERS = ['TK-421', 'TK-710', 'Lieutenant Tanbris', 'Chief Bast'];

/** A value this breach could have had for the directive's condition to match it. */
function actualValue(condition: Condition, breach: RelatedBreach, openedAt: number, r: () => number) {
  const { field, op, value } = condition;
  if (field === 'device') return breach.device;
  if (field === 'threat') return `T${openedAt}`;
  if (op === 'in') {
    const options = value.split(', ');
    return options[Math.floor(r() * options.length)];
  }
  if (op === 'matches') return value.replace('*', String(1 + Math.floor(r() * 12)).padStart(2, '0'));
  if (op === 'between') {
    const [low, high] = value.split('–').map(Number);
    return String(Math.round(low + r() * (high - low)));
  }
  // "< 72", "< 90s", "> 5": a number on the right side of the limit, keeping its unit.
  const [, digits, unit] = value.match(/^(-?\d+(?:\.\d+)?)(.*)$/) ?? [];
  if (digits && /^[<>]/.test(op)) {
    const limit = Number(digits);
    const gap = Math.max(Math.abs(limit) * (0.05 + r() * 0.3), 0.1);
    const n = op.startsWith('<') ? limit - gap : limit + gap;
    const decimals = digits.split('.')[1]?.length ?? 0;
    return (decimals ? n.toFixed(decimals) : String(op.startsWith('<') ? Math.floor(n) : Math.ceil(n))) + unit;
  }
  return value;
}

export function breachDetail(directive: Directive, breach: RelatedBreach): BreachDetail {
  const r = rng(breach.id + 'detail');
  const crew = crewById(directive.crewId);
  const officer = OFFICERS[Math.floor(r() * OFFICERS.length)];
  const end = breach.minutesOpen;
  const openedAt = breach.resolution === 'referred' || breach.resolution === 'worked' || r() > 0.6 ? 3 : 4;
  const at = (minutes: number) => new Date(new Date(breach.openedAt).getTime() + minutes * 60_000).toISOString();
  const step = (minutes: number, actor: string, text: string): BreachEvent => ({ at: at(minutes), actor, text });

  const matched = directive.evidence.conditions.map((c) => ({ ...c, actual: actualValue(c, breach, openedAt, r) }));

  const opening = [
    step(-(1 + Math.floor(r() * 3)), 'Monitoring', `Signal raised on ${breach.device}`),
    step(0, 'Event bridge', `Breach opened at T${openedAt} for ${crew.name}`),
  ];

  switch (breach.resolution) {
    case 'auto-cleared':
      return {
        threat: openedAt,
        signalCount: 1 + Math.floor(r() * 3),
        handledBy: 'Nobody, closed automatically',
        closeNote: 'The signal cleared before anyone picked it up. No action was taken.',
        matched,
        events: [...opening, step(end, 'Monitoring', 'Signal cleared on its own. Breach closed automatically.')],
      };
    case 'closed-no-action':
      return {
        threat: openedAt,
        signalCount: 1 + Math.floor(r() * 3),
        handledBy: officer,
        closeNote: 'Checked the reading against the baseline. Within the normal range, so closed without action.',
        matched,
        events: [
          ...opening,
          step(Math.max(1, Math.round(end * 0.4)), officer, 'Answered'),
          step(end, officer, 'Closed. No action needed.'),
        ],
      };
    case 'duplicate': {
      const original = `BRC-${Number(breach.id.slice(4)) - 1}`;
      return {
        threat: openedAt,
        signalCount: 2 + Math.floor(r() * 5),
        handledBy: 'Echo scanner',
        closeNote: `The same fault as ${original}, raised again while that one was still open.`,
        matched,
        events: [...opening, step(end, 'Echo scanner', `Closed as a duplicate of ${original}`)],
      };
    }
    case 'worked':
      return {
        threat: 3,
        signalCount: 1 + Math.floor(r() * 4),
        handledBy: officer,
        closeNote: 'Reset the sensor and watched the reading settle. A minor fault, fixed on the spot.',
        matched,
        events: [
          ...opening,
          step(Math.round(end * 0.2), officer, 'Answered'),
          step(Math.round(end * 0.6), officer, 'Reset the sensor on site'),
          step(end, officer, 'Resolved. Minor fault.'),
        ],
      };
    case 'referred': {
      const threat = r() < 0.5 ? 1 : 2;
      return {
        threat,
        signalCount: 4 + Math.floor(r() * 12),
        handledBy: `${officer}, then the ${crew.name} watch officer`,
        closeNote:
          'Not a flap. The fault was real and kept getting worse, so it was referred and worked as a major breach until repaired.',
        matched,
        events: [
          ...opening,
          step(Math.round(end * 0.08), officer, 'Answered'),
          step(Math.round(end * 0.2), officer, `Referred to the ${crew.name} watch officer. Raised to T${threat}.`),
          step(end, `${crew.name} watch officer`, 'Resolved after a repair'),
        ],
      };
    }
  }
}
