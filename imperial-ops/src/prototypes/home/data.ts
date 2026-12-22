/* Throwaway sample data in plain words, so the layouts are judged without the theme.
 * Links go to the page in the app that holds the matching thing. */

export const TODAY = 'Monday 28 September';
export const CLOCK = '14:20';

/* ---------- Focus ---------- */

export interface Decision {
  id: string;
  kind: string;
  ask: string;
  why: string;
  facts: { label: string; value: string; bad?: boolean }[];
  yes: string;
  no: string;
  /** What the evidence points to. That button is the primary one. */
  advice: 'yes' | 'no';
  reason: string;
  done: { yes: string; no: string };
  href: string;
}

export const DECISIONS: Decision[] = [
  {
    id: 'storage',
    kind: 'Suggested rule',
    ask: 'Silence storage warm-up warnings?',
    why: 'Storage raises these each time a controller restarts. Most are noise, but three in the past hour were real and someone was paged.',
    facts: [
      { label: 'Would silence', value: '14 alerts an hour' },
      { label: 'Real ones among them', value: '3', bad: true },
      { label: 'Suggested', value: 'This morning, from a repeating pattern' },
    ],
    yes: 'Silence them',
    no: 'Keep them on',
    advice: 'no',
    reason: 'Three of these were real in the past hour.',
    done: { yes: 'Storage warm-up warnings are silenced.', no: 'Storage warm-up warnings stay on.' },
    href: '#/directives/DIR-0435',
  },
  {
    id: 'lift',
    kind: 'Maintenance running late',
    ask: 'Has the lift 3 door repair finished?',
    why: 'It was due to end at 12:59 and nobody has closed it. Alerts from lift 3 stay quiet until someone does.',
    facts: [
      { label: 'Planned', value: '08:59 to 12:59' },
      { label: 'Held back so far', value: '38 alerts' },
      { label: 'Raised by', value: 'Facilities' },
    ],
    yes: 'Close it',
    no: 'Give it 2 more hours',
    advice: 'yes',
    reason: 'Past its planned end by 1h 21m.',
    done: { yes: 'The lift 3 repair is closed. Its alerts are back on.', no: 'The lift 3 repair now ends at 16:20.' },
    href: '#/refits/RFT-2342',
  },
  {
    id: 'orders',
    kind: 'Suggested rule',
    ask: 'Silence duplicate uniform orders?',
    why: 'The order desk files the same ticket twice when it retries. In 90 days, no duplicate has ever needed any work.',
    facts: [
      { label: 'Would silence', value: '6 alerts a day' },
      { label: 'Real ones among them', value: 'None' },
      { label: 'Suggested', value: 'Yesterday, from a repeating pattern' },
    ],
    yes: 'Silence them',
    no: 'Keep them on',
    advice: 'yes',
    reason: 'Every one in 90 days was an exact copy.',
    done: { yes: 'Duplicate uniform orders are silenced.', no: 'Duplicate uniform orders stay on.' },
    href: '#/directives/DIR-0428',
  },
];

/* ---------- Catch up ---------- */

export interface Change {
  id: string;
  time: string;
  what: string;
  more: string;
  link: string;
  href: string;
  /** Still open: it needs someone. */
  open?: boolean;
}

export const CHANGES: { day: string; items: Change[] }[] = [
  {
    day: 'Today',
    items: [
      { id: 'c1', time: '12:59', what: 'The lift 3 door repair ran past its end.', more: 'It was planned for four hours. Alerts from lift 3 are still being held back, 38 so far, until Facilities closes it.', link: 'Open the repair', href: '#/refits/RFT-2342', open: true },
      { id: 'c2', time: '09:12', what: 'A rule was suggested for storage warm-up warnings.', more: 'It would have silenced three alerts that turned out to be real, so it is worth a careful look before anyone approves it.', link: 'Read the evidence', href: '#/directives/DIR-0435', open: true },
    ],
  },
  {
    day: 'Sunday',
    items: [
      { id: 'c3', time: '03:14', what: 'Cooling in hall 2 failed over, and recovered in 11 minutes.', more: 'The standby pump took over as designed. One person was paged, and closed it with no further work. 23 related alerts were folded into the same incident.', link: 'See the incident', href: '#/breaches/BRC-41201' },
    ],
  },
  {
    day: 'Saturday',
    items: [
      { id: 'c4', time: '18:30', what: 'Priya turned off the rule for camera heartbeat gaps.', more: 'Her reason: “We are replacing those cameras this week and I want to see every drop.”', link: 'Open the rule', href: '#/directives/DIR-0380' },
      { id: 'c5', time: '10:05', what: 'Network firmware went out to the last four sites.', more: 'All four came back within two minutes. The maintenance window closed on time.', link: 'See the window', href: '#/refits/RFT-2410' },
    ],
  },
];

/* ---------- Find ---------- */

export interface Thing {
  name: string;
  kind: 'System' | 'Rule' | 'Maintenance' | 'Incident' | 'Page';
  /** The answer, in a sentence. */
  answer: string;
  href: string;
  also?: string;
}

export const THINGS: Thing[] = [
  { name: 'Storage', kind: 'System', answer: 'Needs a look. 3 alerts paged someone in the past hour.', href: '#/signals', also: 'disk controller backup' },
  { name: 'Cooling', kind: 'System', answer: 'Healthy. It failed over on Sunday and recovered in 11 minutes.', href: '#/signals', also: 'hvac pump temperature hall' },
  { name: 'Network', kind: 'System', answer: 'Healthy. A firmware update is running until 15:30.', href: '#/signals', also: 'relay router wifi packet' },
  { name: 'Lifts', kind: 'System', answer: 'Lift 3 is out for a repair that is running late. The others are healthy.', href: '#/signals', also: 'elevator door' },
  { name: 'Access control', kind: 'System', answer: 'Healthy. No alerts have reached anyone today.', href: '#/signals', also: 'door badge security' },
  { name: 'Cameras', kind: 'System', answer: 'Healthy. Heartbeat gaps are showing again while units are replaced.', href: '#/signals', also: 'cctv heartbeat' },
  { name: 'Lift 3 door repair', kind: 'Maintenance', answer: 'Was due to end at 12:59. Still open.', href: '#/refits/RFT-2342', also: 'elevator facilities late' },
  { name: 'Network firmware, north site', kind: 'Maintenance', answer: 'Running now, until 15:30.', href: '#/refits/RFT-2410', also: 'relay update' },
  { name: 'Power load test', kind: 'Maintenance', answer: 'Running now, until 17:00.', href: '#/refits/RFT-2398', also: 'generator battery' },
  { name: 'Door controller upgrade', kind: 'Maintenance', answer: 'Tomorrow, 09:00 to 11:00.', href: '#/refits/RFT-2422', also: 'access security' },
  { name: 'Storage warm-up warnings', kind: 'Rule', answer: 'Suggested. It would have hidden three real alerts.', href: '#/directives/DIR-0435', also: 'silence disk' },
  { name: 'Duplicate uniform orders', kind: 'Rule', answer: 'Suggested. Every match in 90 days was a copy.', href: '#/directives/DIR-0428', also: 'silence order desk' },
  { name: 'Short network drops', kind: 'Rule', answer: 'On. It silenced 61 alerts today, none of them real.', href: '#/directives/DIR-0409', also: 'silence packet loss' },
  { name: 'Cooling failover, hall 2', kind: 'Incident', answer: 'Closed on Sunday after 11 minutes.', href: '#/breaches/BRC-41201', also: 'pump hvac' },
  { name: 'Alerts', kind: 'Page', answer: 'Every alert as it arrives, and what became of it.', href: '#/signals', also: 'stream live' },
  { name: 'Maintenance', kind: 'Page', answer: 'Planned work, team by team.', href: '#/refits', also: 'windows calendar schedule' },
  { name: 'Rules', kind: 'Page', answer: 'What gets silenced, and what is waiting for approval.', href: '#/directives', also: 'silence approve' },
  { name: 'Incidents', kind: 'Page', answer: 'Everything a team has had to work on.', href: '#/breaches', also: 'outage history' },
];

/** What the page offers before anyone types: the things most likely to be wanted. */
export const PICK_UP = ['Lift 3 door repair', 'Storage warm-up warnings', 'Network firmware, north site'];

/** Every word typed has to start a word somewhere in the thing. Names come before the rest. */
export function find(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const starts = (text: string, word: string) => text.toLowerCase().split(/[\s,-]+/).some((w) => w.startsWith(word));
  return THINGS.filter((t) => words.every((w) => starts(`${t.name} ${t.kind} ${t.also ?? ''}`, w)))
    .map((t) => ({ t, rank: words.filter((w) => starts(t.name, w)).length }))
    .sort((a, b) => b.rank - a.rank)
    .slice(0, 6)
    .map((r) => r.t);
}

/* ---------- Day ---------- */

export interface Planned {
  id: string;
  name: string;
  team: string;
  /** Hours on today's clock. 14.33 is 14:20, 25 is 01:00 tomorrow. */
  from: number;
  to: number;
  expect: string;
  late?: boolean;
  href: string;
}

export const NOW_HOUR = 14 + 20 / 60;

export const PLANNED: Planned[] = [
  { id: 'p1', name: 'Lift 3 door repair', team: 'Facilities', from: 12, to: 14.33, late: true, expect: 'It should have ended at 12:59. Until someone closes it, a real fault in lift 3 would go unnoticed.', href: '#/refits/RFT-2342' },
  { id: 'p2', name: 'Network firmware', team: 'Network', from: 13.5, to: 15.5, expect: 'The site drops off twice while it restarts. Packet loss alerts from the north site are held back.', href: '#/refits/RFT-2410' },
  { id: 'p3', name: 'Power load test', team: 'Power', from: 12, to: 17, expect: 'Battery and generator alerts are expected throughout. Anything from cooling is not part of this.', href: '#/refits/RFT-2398' },
  { id: 'p4', name: 'Backup rotation', team: 'Storage', from: 18, to: 18.75, expect: 'Runs every evening. Last night it held back 21 alerts, all of them expected.', href: '#/refits/RFT-2291' },
  { id: 'p5', name: 'Database failover drill', team: 'Platform', from: 18.5, to: 20.5, expect: 'Two short outages, on purpose. The on-call engineer for Platform knows, and is watching.', href: '#/refits' },
  { id: 'p6', name: 'Certificate renewal', team: 'Security', from: 22, to: 22.5, expect: 'Sign-ins may fail once and then work on the next try. It has never run long.', href: '#/refits/RFT-2280' },
];

export const hhmm = (h: number) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
