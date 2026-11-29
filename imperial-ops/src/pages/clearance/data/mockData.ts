/* Mock data: the streams, sub-streams and crews, and the people who've been let
 * in. In the real app, the tree comes from the org structure and the people from the clearance
 * system; the page only ever sees these shapes (model/types.ts). */

import type { Person, Scope, ScopeKind } from '../model/types';

/** Only addresses at this domain can be summoned. */
export const WORK_DOMAIN = 'imperial.navy';

/** The signed-in commander. They can't change their own clearance, so they can't lock themselves out. */
export const ME = 'piett';

const slug = (name: string) => name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** A branch of the tree; its id is its path, so `ds/power/reactor-core` reads as where it sits. */
function scope(kind: ScopeKind, name: string, parent: string, children: (path: string) => Scope[] = () => []): Scope {
  const id = parent ? `${parent}/${slug(name)}` : slug(name);
  return { id, name, kind, children: children(id) };
}

const crews = (...names: string[]) => (parent: string) => names.map((name) => scope('crew', name, parent));

export const STREAMS: Scope[] = [
  scope('stream', 'Death Star Operations', '', (ds) => [
    scope('substream', 'Power & propulsion', ds, crews('Reactor Core', 'Tractor Beam Ops', 'Hypermatter Supply', 'Coolant Systems')),
    scope('substream', 'Station systems', ds, crews('Facilities', 'Life Support', 'Turbolift Refit', 'Waste Management')),
    scope('substream', 'Superlaser', ds, crews('Superlaser Targeting', 'Kyber Crystal Handling', 'Firing Control')),
  ]),
  scope('stream', 'Imperial Navy', '', (navy) => [
    scope('substream', 'Flight operations', navy, crews('TIE Hangar Ops', 'Flight Control', 'Pilot Readiness')),
    scope('substream', 'Fleet logistics', navy, crews('Fleet Supply', 'Shipyard Liaison', 'Fuel Depots', 'Spare Parts')),
    scope('substream', 'Hyperdrive', navy, crews('Hyperdrive Refit', 'Navicomputer Support')),
  ]),
  scope('stream', 'Imperial Security Bureau', '', (isb) => [
    scope('substream', 'Communications', isb, crews('HoloNet Comms', 'Comlink Encryption', 'Relay Network')),
    scope('substream', 'Intelligence', isb, crews('Probe Droid Network', 'Signals Analysis')),
    scope('substream', 'Detention', isb, crews('Detention Block AA-23', 'Prisoner Transfer')),
  ]),
  scope('stream', 'Stormtrooper Corps', '', (corps) => [
    scope('substream', 'Security', corps, crews('Base Security', 'Patrol Scheduling')),
    scope('substream', 'Armoury', corps, crews('Armory & Logistics', 'Armour Fitting', 'Weapons Calibration')),
    scope('substream', 'Training', corps, crews('Academy Systems')),
  ]),
];

const day = (d: number, h = 0) => new Date(Date.UTC(2026, 8, 28 - d, 14 - h, 20)).toISOString();

export const PEOPLE: Person[] = [
  {
    id: 'piett',
    name: 'Admiral Piett',
    email: 'f.piett@imperial.navy',
    role: 'commander',
    status: 'active',
    grants: ['death-star-operations', 'imperial-navy', 'imperial-security-bureau', 'stormtrooper-corps'],
    summonedAt: day(410),
    lastSeen: day(0),
    history: [{ at: day(410), by: 'Grand Moff Tarkin', text: 'Summoned as a commander, to every stream' }],
  },
  {
    id: 'veers',
    name: 'General Veers',
    email: 'm.veers@imperial.navy',
    role: 'commander',
    status: 'active',
    grants: ['stormtrooper-corps', 'imperial-navy/flight-operations'],
    summonedAt: day(300),
    lastSeen: day(0, 3),
    history: [
      { at: day(40), by: 'Admiral Piett', text: 'Made a commander' },
      { at: day(300), by: 'Admiral Piett', text: 'Summoned to Stormtrooper Corps and Flight operations' },
    ],
  },
  {
    id: 'ozzel',
    name: 'Admiral Ozzel',
    email: 'k.ozzel@imperial.navy',
    role: 'officer',
    status: 'active',
    grants: ['imperial-navy/hyperdrive', 'imperial-navy/fleet-logistics/fuel-depots'],
    summonedAt: day(220),
    lastSeen: day(6),
    history: [
      { at: day(12), by: 'Admiral Piett', text: 'Removed Flight operations' },
      { at: day(220), by: 'Admiral Piett', text: 'Summoned to Imperial Navy' },
    ],
  },
  {
    id: 'motti',
    name: 'Admiral Motti',
    email: 'c.motti@imperial.navy',
    role: 'officer',
    status: 'active',
    grants: ['death-star-operations/superlaser', 'death-star-operations/power-and-propulsion/reactor-core'],
    summonedAt: day(180),
    lastSeen: day(1),
    history: [{ at: day(180), by: 'Admiral Piett', text: 'Summoned to Superlaser and Reactor Core' }],
  },
  {
    id: 'tagge',
    name: 'General Tagge',
    email: 'c.tagge@imperial.navy',
    role: 'officer',
    status: 'active',
    grants: ['death-star-operations'],
    summonedAt: day(176),
    lastSeen: day(0, 6),
    history: [{ at: day(176), by: 'Admiral Piett', text: 'Summoned to Death Star Operations' }],
  },
  {
    id: 'thrawn',
    name: 'Grand Admiral Thrawn',
    email: 'thrawn@imperial.navy',
    role: 'officer',
    status: 'active',
    grants: ['imperial-security-bureau/intelligence', 'imperial-security-bureau/communications/holonet-comms', 'imperial-navy/fleet-logistics'],
    summonedAt: day(90),
    lastSeen: day(0, 1),
    history: [
      { at: day(30), by: 'General Veers', text: 'Added Fleet logistics' },
      { at: day(90), by: 'Admiral Piett', text: 'Summoned to Intelligence and HoloNet Comms' },
    ],
  },
  {
    id: 'pryce',
    name: 'Governor Pryce',
    email: 'a.pryce@imperial.navy',
    role: 'officer',
    status: 'active',
    grants: ['imperial-navy/fleet-logistics/shipyard-liaison', 'imperial-navy/fleet-logistics/fleet-supply'],
    summonedAt: day(140),
    lastSeen: day(3),
    history: [{ at: day(140), by: 'Admiral Piett', text: 'Summoned to Shipyard Liaison and Fleet Supply' }],
  },
  {
    id: 'krennic',
    name: 'Director Krennic',
    email: 'o.krennic@imperial.navy',
    role: 'officer',
    status: 'active',
    grants: ['death-star-operations/superlaser/kyber-crystal-handling', 'death-star-operations/superlaser/firing-control'],
    summonedAt: day(260),
    lastSeen: day(21),
    history: [
      { at: day(25), by: 'Admiral Piett', text: 'Removed Superlaser Targeting' },
      { at: day(260), by: 'Admiral Piett', text: 'Summoned to Superlaser' },
    ],
  },
  {
    id: 'erso',
    name: 'G. Erso',
    email: 'g.erso@imperial.navy',
    role: 'officer',
    status: 'summoned',
    grants: ['death-star-operations/superlaser/kyber-crystal-handling'],
    summonedAt: day(2),
    history: [{ at: day(2), by: 'Director Krennic', text: 'Summoned to Kyber Crystal Handling' }],
  },
  {
    id: 'pellaeon',
    name: 'Captain Pellaeon',
    email: 'g.pellaeon@imperial.navy',
    role: 'officer',
    status: 'active',
    grants: ['imperial-navy/flight-operations', 'imperial-navy/hyperdrive'],
    summonedAt: day(70),
    lastSeen: day(0, 2),
    history: [{ at: day(70), by: 'General Veers', text: 'Summoned to Flight operations and Hyperdrive' }],
  },
  {
    id: 'vanto',
    name: 'E. Vanto',
    email: 'e.vanto@imperial.navy',
    role: 'officer',
    status: 'summoned',
    grants: ['imperial-security-bureau/intelligence/signals-analysis'],
    summonedAt: day(0, 4),
    history: [{ at: day(0, 4), by: 'Grand Admiral Thrawn', text: 'Summoned to Signals Analysis' }],
  },
  {
    id: 'ree',
    name: 'Captain Ree',
    email: 'c.ree@imperial.navy',
    role: 'officer',
    status: 'active',
    grants: ['imperial-navy/flight-operations/tie-hangar-ops', 'imperial-navy/flight-operations/pilot-readiness'],
    summonedAt: day(60),
    lastSeen: day(0, 5),
    history: [{ at: day(60), by: 'General Veers', text: 'Summoned to TIE Hangar Ops and Pilot Readiness' }],
  },
  {
    id: 'sloane',
    name: 'Admiral Sloane',
    email: 'r.sloane@imperial.navy',
    role: 'officer',
    status: 'active',
    grants: ['imperial-security-bureau/detention', 'stormtrooper-corps/security'],
    summonedAt: day(120),
    lastSeen: day(2),
    history: [{ at: day(120), by: 'Admiral Piett', text: 'Summoned to Detention and Security' }],
  },
  {
    id: 'hux',
    name: 'B. Hux',
    email: 'b.hux@imperial.navy',
    role: 'officer',
    status: 'summoned',
    grants: ['stormtrooper-corps/training'],
    summonedAt: day(9),
    history: [{ at: day(9), by: 'General Veers', text: 'Summoned to Training' }],
  },
  {
    id: 'konstantine',
    name: 'Admiral Kassius Konstantine of the Seventh Fleet',
    email: 'kassius.konstantine.seventh-fleet@imperial.navy',
    role: 'officer',
    status: 'active',
    grants: [],
    summonedAt: day(200),
    lastSeen: day(64),
    history: [
      { at: day(15), by: 'Admiral Piett', text: 'Removed Fleet logistics' },
      { at: day(200), by: 'Admiral Piett', text: 'Summoned to Fleet logistics' },
    ],
  },
];
