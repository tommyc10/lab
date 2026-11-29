/* Mock data: every breach and its journey. This is the file the real backend replaces
 * (one call to search breaches, one to fetch a breach's lifecycle). Nothing else in
 * the app knows the data is fake.
 *
 * The breaches are the Directives page's own: each directive's sample breaches, with the same ids,
 * so a breach opened there is the same breach here. A few more fit no directive at all;
 * those are the real faults, and two of them are with the Imperial Ops crew right now.
 *
 * What became of a breach depends on the directives as they stand. A breach only records
 * which directive it fits; `lifecycleOf` decides whether that silenced it. Sanction a directive on
 * the Directives page and its breaches here change from "delivered" to "silenced". */

import { NOW } from '../../../lib/clock';
import { SAMPLES } from '../../refits/data/mockData';
import { DIRECTIVES, crewById, breachDetail, divisionById } from '../../directives/data/mockData';
import type { RelatedBreach, Directive } from '../../directives/model/types';
import type { End, EnrichedField, Lifecycle, Station, Step } from '../model/types';
import { REACHED } from '../model/lifecycle';

const MINUTE = 60_000;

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

/** A breach as the feed has it: the row, which directive it fits, and who it belongs to. */
interface Entry {
  breach: RelatedBreach;
  crewId: string;
  directiveId?: string;
  /** It's with the Imperial Ops crew right now. */
  pending?: boolean;
}

const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 60 * MINUTE).toISOString();

/** The real faults: no directive fits them. */
const UNMATCHED: Entry[] = (
  [
    ['BRC-41208', 'Reactor containment field fluctuating', 'reactor-core-main', 'reactor', 0.07, 'worked', 0, true],
    ['BRC-41207', 'Life support pressure dropping, deck 14', 'executor-deck14-air', 'lifesupport', 0.12, 'worked', 0, true],
    ['BRC-41201', 'Detention level AA-23 security door forced', 'aa23-blast-door-1', 'detention', 1.4, 'referred', 212],
    ['BRC-41196', 'Hangar bay 327 magnetic seal fault', 'hangar-327-magseal', 'hangar', 3.2, 'worked', 64],
    ['BRC-41190', 'HoloNet relay unreachable, Scarif', 'holonet-relay-scarif', 'holonet', 5.5, 'referred', 341],
    ['BRC-41183', 'Hyperdrive coolant leak, ISD Devastator', 'motivator-isd-devastator', 'hyperdrive', 9, 'worked', 97],
    ['BRC-41177', 'Tractor beam generator 2 offline', 'tb-generator-02', 'tractor', 14, 'worked', 121],
    ['BRC-41169', 'Armory deck 5 door held open', 'armory-deck-5-door', 'armory', 21, 'worked', 38],
    ['BRC-41160', 'Trash compactor 3263827 walls not responding', 'compactor-3263827', 'facilities', 30, 'referred', 188],
    ['BRC-41152', 'Reactor coolant pump bank B vibration', 'coolant-pump-bank-b', 'reactor', 44, 'worked', 73],
  ] as const
).map(([id, title, device, crewId, ago, resolution, minutesOpen, pending]) => ({
  breach: { id, title, device, openedAt: hoursAgo(ago), resolution, minutesOpen },
  crewId,
  pending,
}));

const RECORDS: Entry[] = [
  ...UNMATCHED,
  ...DIRECTIVES.flatMap((directive) => directive.related.map((breach) => ({ breach, crewId: directive.crewId, directiveId: directive.id }))),
].sort((a, b) => b.breach.openedAt.localeCompare(a.breach.openedAt));

const OPS = ['Chief Bast', 'Lieutenant Tanbris', 'Commander Praji', 'TK-710'];

const CAUSE: { [crewId: string]: string } = {
  reactor: 'Load imbalance on a main bus. The reading is outside what a watch change explains.',
  tractor: 'A coupling running hot under sustained load, not a transient flap.',
  facilities: 'A mechanical fault. The unit is not responding to a reset.',
  detention: 'A physical breach of a secured door, confirmed by two sensors.',
  lifesupport: 'A slow leak. Pressure has fallen steadily for several minutes.',
  hyperdrive: 'Coolant loss in the motivator loop. Calibration is drifting with it.',
  hangar: 'The seal emitter has failed and the backup is carrying the bay.',
  holonet: 'The relay has stopped answering. Traffic is rerouting through one remaining path.',
  armory: 'A door interlock is reporting open with no drill scheduled.',
};

/** Work out a breach's whole journey, given the directives as they stand. */
function lifecycleOf(record: Entry, directives: Directive[]): Lifecycle {
  const { breach, crewId } = record;
  const r = rng(breach.id + 'life');
  const crew = crewById(crewId);
  const directive = record.directiveId ? directives.find((x) => x.id === record.directiveId) : undefined;
  const detail = directive ? breachDetail(directive, breach) : undefined;
  const raised = new Date(breach.openedAt).getTime();
  const real = breach.resolution === 'worked' || breach.resolution === 'referred';
  const raisedAt = detail ? (real ? 3 : detail.threat) : 3;
  const threat = detail?.threat ?? (breach.resolution === 'referred' ? 1 : 2);

  // A few were raised inside a refit for their crew: expected, so held.
  const planned = SAMPLES.tidy.find((w) => w.crewId === crewId);
  const refit = planned && !real && r() < 0.22 ? { id: planned.id, name: planned.name } : undefined;
  const foldedInto = `BRC-${Number(breach.id.slice(4)) - 1}`;

  const end: End = refit
    ? 'held'
    : directive?.status === 'active'
      ? 'silenced'
      : breach.resolution === 'duplicate'
        ? 'folded'
        : !real
          ? 'chatter'
          : record.pending
            ? 'enriching'
            : 'delivered';

  // The times it reached each checkpoint. The checks are machines and take fractions of a
  // second; enrichment is people and takes minutes.
  const at = {
    refits: raised + 180 + Math.round(r() * 120),
    directives: raised + 420 + Math.round(r() * 200),
    duplicates: raised + 900 + Math.round(r() * 500),
    enrichment: raised + 2_000 + Math.round(r() * 1_500),
  };
  const enrichTook = (2 + r() * 7) * MINUTE;
  const delivered = at.enrichment + enrichTook;
  const closed = raised + Math.max(breach.minutesOpen * MINUTE, enrichTook + 6 * MINUTE);

  const stopAt = REACHED[end] - 1;
  const verdicts: [Station['id'], number, string][] = [
    ['raised', raised, `By a sensor, at T${raisedAt}`],
    ['refits', at.refits, refit ? `Inside ${refit.id}. Held.` : 'No planned work covers it'],
    [
      'directives',
      at.directives,
      !directive ? 'No directive fits' : directive.status === 'active' ? `Fits ${directive.id}. Silenced.` : `Fits ${directive.id} (${directive.status}). Let through.`,
    ],
    ['duplicates', at.duplicates, end === 'folded' ? `Same as ${foldedInto}. Folded.` : 'Nothing like it is open'],
    [
      'enrichment',
      end === 'chatter' ? raised + breach.minutesOpen * MINUTE : at.enrichment,
      end === 'chatter' ? 'Cleared on its own. Not sent.' : end === 'enriching' ? 'With the crew now' : 'Enriched',
    ],
    ['delivered', delivered, `To ${crew.name} at T${threat}`],
  ];
  const stations = verdicts.map(([id, time, verdict], i): Station => {
    if (i > stopAt) return { id, state: 'unreached', verdict: '' };
    const state = i < stopAt ? 'passed' : end === 'enriching' ? 'current' : 'stopped';
    return { id, state, at: time, verdict };
  });

  // What the crew adds: the dispatch as it was raised, and as they leave it.
  const by = OPS[Math.floor(r() * OPS.length)];
  const similar = 1 + Math.floor(r() * 4);
  const fields: EnrichedField[] = [
    { label: 'Threat level', before: `T${raisedAt}`, after: `T${threat}` },
    { label: 'Crew', before: 'Unassigned', after: crew.name },
    { label: 'System', before: 'Unknown', after: divisionById(crew.divisionId).name },
    { label: 'Likely cause', before: 'None given', after: CAUSE[crewId] },
    { label: 'Protocol', before: 'None linked', after: `PRT-${100 + Math.floor(r() * 80)} · ${crew.name} first response` },
    { label: 'Seen before', before: 'Not checked', after: `${similar} similar in the last 30 days, ${Math.max(1, similar - 1)} resolved the same way` },
  ];
  // Still with the crew: they've got as far as the first two.
  const enrichment =
    end === 'delivered'
      ? { by, sentAt: at.enrichment, doneAt: delivered, fields }
      : end === 'enriching'
        ? { by, sentAt: at.enrichment, fields: fields.map((f, i) => (i < 2 ? f : { ...f, after: undefined })) }
        : undefined;

  const steps: Step[] =
    end !== 'delivered'
      ? []
      : [
          { at: delivered + (1 + r() * 5) * MINUTE, actor: `${crew.name} watch officer`, text: 'Answered' },
          ...(breach.resolution === 'referred'
            ? [{ at: delivered + (8 + r() * 10) * MINUTE, actor: `${crew.name} watch officer`, text: 'Referred. Worked as a major breach.' }]
            : []),
          { at: closed, actor: `${crew.name} watch officer`, text: breach.resolution === 'referred' ? 'Resolved after a repair' : 'Resolved. A minor fault.' },
        ];

  const summary = {
    held: `Raised during ${refit?.name ?? 'planned work'}, so it was held back. Nobody was told.`,
    silenced: real
      ? `Silenced by ${directive?.id}, and it shouldn't have been: this was a real breach.`
      : `Silenced by ${directive?.id} less than a second after it was raised. Nobody saw it.`,
    folded: `The same fault as ${foldedInto}, which was already open. It was added to that one.`,
    chatter: `It passed every check, then cleared on its own. It was never sent for enrichment.`,
    enriching: `Not chatter. It's with the Imperial Ops crew now, being enriched before ${crew.name} gets it.`,
    delivered: `Not chatter. Enriched by ${by} and delivered to ${crew.name}.`,
  }[end];

  return {
    breach,
    crewId,
    end,
    real,
    summary,
    stations,
    directive,
    matched: detail?.matched ?? [],
    refit,
    foldedInto: end === 'folded' ? foldedInto : undefined,
    enrichment,
    steps,
    signalCount: detail?.signalCount ?? 1 + Math.floor(r() * 6),
    raisedAt,
    threat,
  };
}

/** Every breach with its journey, newest first. */
export const lifecycles = (directives: Directive[]): Lifecycle[] => RECORDS.map((record) => lifecycleOf(record, directives));
