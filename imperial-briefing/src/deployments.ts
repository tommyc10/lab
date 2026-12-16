// Troop deployments: how troopers move (a flow, like a service), where they are (regions),
// and what is moving when (lifts). All made up.

import type { Service } from './services'

// ---- How troopers move ----

export const TROOP_FLOW: Service = {
  id: 'troops', name: 'Troop deployments', area: 'Field', stage: 'Live', rollout: 'Live across ten regions', owner: 'Sector Command',
  pitch: 'Where every trooper is, where they go next, and how they get there.',
  start: 'Follow one squad',
  parts: [
    { id: 'academy', kind: 'academy', name: 'Academy', tech: 'Carida', col: 0, row: 1, does: 'Trains new troopers for twelve weeks.', why: 'Every trooper in every region started here.', down: 'Nobody new graduates. Regions are kept going by moving troopers between them.', stops: [] },
    { id: 'command', kind: 'command', name: 'Sector Command', tech: 'Force planner', col: 1, row: 0, does: 'Decides which region gets the next squad.', why: 'It sees every region at once, so the shortest one goes first.', down: 'Squads wait at the depot until an officer assigns them by hand.', stops: [] },
    { id: 'muster', kind: 'muster', name: 'Depot', tech: 'Muster yard', col: 1, row: 1, does: 'Forms troopers into squads and kits them out.', why: 'A squad leaves together, with everything it needs.', down: 'Squads cannot be formed. Lifts leave half empty.', stops: [] },
    { id: 'lift', kind: 'ship', name: 'Lift', tech: 'Fleet transport', col: 2, row: 1, does: 'Carries squads along the hyperspace lanes.', why: 'One lift a day goes out from Carida, and urgent ones leave within hours.', down: 'Squads wait at the depot. Regions are told how late they will be.', stops: [] },
    { id: 'garrison', kind: 'garrison', name: 'Garrison', tech: 'Regional base', col: 3, row: 1, does: 'Is home to the troopers in a region.', why: 'Troopers are fed, armed and briefed in one place.', down: 'Troopers fall back to the nearest garrison in the same region.', stops: [] },
    { id: 'report', kind: 'report', name: 'Strength report', tech: 'Readiness feed', col: 3, row: 0, does: 'Tells Sector Command how many troopers each garrison has, every morning.', why: 'A region that is running short is noticed before it is in trouble.', down: 'Command plans from yesterday\'s numbers and asks garrisons by comlink.', stops: [] },
    { id: 'patrol', kind: 'patrol', name: 'Patrol', tech: 'Field duty', col: 4, row: 1, does: 'Is where troopers spend their tour: gates, streets and outposts.', why: 'This is the whole point of the rest of the chart.', down: 'Patrols shrink to the gates and the garrison walls.', stops: [] },
    { id: 'medbay', kind: 'medbay', name: 'Medbay', tech: 'Field medical', col: 4, row: 2, does: 'Treats injured troopers and checks everyone at the end of a tour.', why: 'A trooper is only counted as ready once the medbay says so.', down: 'Injured troopers are lifted to the nearest region with a medbay.', stops: [] },
  ],
  roads: [['academy', 'muster'], ['command', 'muster'], ['muster', 'lift'], ['lift', 'garrison'], ['garrison', 'patrol'], ['garrison', 'report'], ['report', 'command'], ['patrol', 'medbay']],
  scenarios: [
    { id: 'ship', name: 'A new squad ships out', end: 'Twelve weeks of training, three days of travel, and a patrol the next morning.', steps: [
      { at: 'academy', title: 'Forty troopers graduate', text: 'Twelve weeks at Carida. They pass out on a Friday.', carry: '40 troopers', ms: 0, call: '', when: 'Week 12' },
      { at: 'report', title: 'Lothal is running short', text: 'This morning\'s report says Lothal has 360 fewer troopers than it needs.', carry: '360 short', ms: 0, call: '', when: 'Day 1, 06:00', tone: 'alarm' },
      { at: 'command', title: 'Command sends them to Lothal', text: 'Lothal is the shortest region with a lift going that way this week.', carry: 'To Lothal', ms: 0, call: '', when: 'Day 1, 09:00' },
      { at: 'muster', title: 'They form up at the depot', text: 'Four squads of ten, with armour, rifles and rations for the trip.', carry: '4 squads', ms: 0, call: '', when: 'Day 1' },
      { at: 'lift', title: 'A lift carries them out', text: 'The Arquitens Vigil takes the Hydian Way. Four days to Lothal.', carry: 'Vigil, 4 days', ms: 0, call: '', when: 'Day 2 to 5' },
      { at: 'garrison', title: 'They land at Lothal', text: 'The garrison takes them in, and tomorrow\'s report shows 40 more.', carry: '40 troopers', ms: 0, call: '', when: 'Day 5' },
      { at: 'patrol', title: 'First patrol the next morning', text: 'Each squad is paired with one that has been there a year.', carry: 'On patrol', ms: 0, call: '', when: 'Day 6', tone: 'clear' },
    ] },
    { id: 'help', name: 'A region calls for help', end: 'From the call to troopers on the ground in under two days.', steps: [
      { at: 'patrol', title: 'Unrest on Ferrix', text: 'Crowds at the foundry. The patrols there are outnumbered.', carry: 'Need help', ms: 0, call: '', when: 'Hour 0', tone: 'alarm' },
      { at: 'garrison', title: 'The garrison asks for more', text: 'It has 410 troopers. It needs 600 to hold the town.', carry: '190 short', ms: 0, call: '', when: 'Hour 0', tone: 'alarm' },
      { at: 'report', title: 'The report is sent at once', text: 'An urgent report does not wait for the morning.', carry: 'Urgent', ms: 0, call: '', when: 'Hour 1', tone: 'alarm' },
      { at: 'command', title: 'Command sends the reserve', text: '120 riot troopers are kept ready at Carida for exactly this.', carry: '120 in reserve', ms: 0, call: '', when: 'Hour 2' },
      { at: 'lift', title: 'The fastest lift leaves', text: 'Gozanti 7 is fuelled and waiting. It leaves within the hour.', carry: 'Gozanti 7', ms: 0, call: '', when: 'Hour 3' },
      { at: 'garrison', title: 'Reinforcements land', text: 'The reserve lands at the foundry gate, two days after the call.', carry: '120 troopers', ms: 0, call: '', when: 'Day 2', tone: 'clear' },
    ] },
    { id: 'home', name: 'A tour ends', end: 'Eighteen months on patrol, a check at the medbay, then home and new orders.', steps: [
      { at: 'patrol', title: 'Eighteen months are up', text: 'Each tour lasts eighteen months. The squad\'s replacement is already on the way.', carry: 'Tour ends', ms: 0, call: '', when: 'Month 18' },
      { at: 'medbay', title: 'Checked at the medbay', text: 'Everyone is seen before they leave. Anyone injured is treated first.', carry: 'All fit', ms: 0, call: '', when: 'Month 18', tone: 'clear' },
      { at: 'garrison', title: 'They hand over', text: 'The new squad walks every route with them for a week.', carry: 'Handover', ms: 0, call: '', when: 'Month 18, week 1' },
      { at: 'lift', title: 'A lift takes them home', text: 'The lift that brought the new squad carries them back.', carry: 'Going home', ms: 0, call: '', when: 'Month 18, week 2' },
      { at: 'muster', title: 'Back at the depot', text: 'Two weeks of leave, then Command decides where they go next.', carry: 'On leave', ms: 0, call: '', when: 'Month 18, week 3' },
    ] },
  ],
  questions: [],
}

// ---- Where they are ----

export type Status = 'active' | 'waiting' | 'warning' | 'danger'
export const STATE: Record<Status, string> = { active: 'Steady', waiting: 'Reinforcing', warning: 'Short', danger: 'Under strain' }
export const RINGS = ['Core', 'Colonies', 'Inner Rim', 'Mid Rim', 'Outer Rim'] as const
export type Ring = (typeof RINGS)[number]

export type Region = {
  id: string
  code: string
  name: string
  sector: string
  ring: Ring
  /** where it sits on its ring, in degrees clockwise from the right */
  angle: number
  garrison: string
  commander: string
  troopers: number
  needed: number
  status: Status
  note: string
  units: { name: string; count: number }[]
  lane: string
  days: number
}

export const DEPOT = 'carida'

export const REGIONS: Region[] = [
  { id: 'coruscant', code: 'GAR-COR', name: 'Coruscant', sector: 'Corusca sector', ring: 'Core', angle: 205, garrison: 'Imperial Center Garrison', commander: 'Commander Aric Vell', troopers: 12400, needed: 12000, status: 'active', note: 'Fully staffed. Most troopers here guard the government district.', units: [{ name: 'Stormtroopers', count: 9800 }, { name: 'Shock troopers', count: 1600 }, { name: 'Scout troopers', count: 400 }, { name: 'Walker crews', count: 600 }], lane: 'Perlemian Trade Route', days: 1 },
  { id: 'corellia', code: 'GAR-CRL', name: 'Corellia', sector: 'Corellian sector', ring: 'Core', angle: 25, garrison: 'Coronet City Garrison', commander: 'Captain Ilsa Draven', troopers: 5600, needed: 5500, status: 'active', note: 'Steady. The shipyards are guarded day and night.', units: [{ name: 'Stormtroopers', count: 4700 }, { name: 'Shoretroopers', count: 500 }, { name: 'Scout troopers', count: 400 }], lane: 'Corellian Run', days: 1 },
  { id: 'carida', code: 'GAR-CAR', name: 'Carida', sector: 'Carida sector', ring: 'Colonies', angle: 305, garrison: 'Carida Academy and Depot', commander: 'Commandant Hesk Moro', troopers: 8200, needed: 8000, status: 'active', note: 'The depot. Every new trooper trains here, and every lift leaves from here.', units: [{ name: 'Cadets', count: 6200 }, { name: 'Instructors', count: 800 }, { name: 'Riot reserve', count: 1200 }], lane: 'Home depot', days: 0 },
  { id: 'kashyyyk', code: 'GAR-KAS', name: 'Kashyyyk', sector: 'Mytaranor sector', ring: 'Mid Rim', angle: 325, garrison: 'Kachirho Outpost', commander: 'Captain Tor Benn', troopers: 1980, needed: 2000, status: 'active', note: 'Steady. Scouts patrol the forest edge on speeder bikes.', units: [{ name: 'Stormtroopers', count: 1300 }, { name: 'Scout troopers', count: 520 }, { name: 'Walker crews', count: 160 }], lane: 'Shag Ylat route', days: 3 },
  { id: 'jedha', code: 'GAR-JED', name: 'Jedha', sector: 'Terabath sector', ring: 'Mid Rim', angle: 140, garrison: 'Jedha City Garrison', commander: 'Captain Mara Quell', troopers: 1150, needed: 1400, status: 'warning', note: 'Short by 250. Mining shifts doubled and patrols have been stretched to cover them.', units: [{ name: 'Stormtroopers', count: 900 }, { name: 'Walker crews', count: 120 }, { name: 'Scout troopers', count: 130 }], lane: 'Hydian Way', days: 3 },
  { id: 'lothal', code: 'GAR-LOT', name: 'Lothal', sector: 'Lothal sector', ring: 'Outer Rim', angle: 100, garrison: 'Capital City Garrison', commander: 'Commander Rel Ashby', troopers: 2240, needed: 2600, status: 'waiting', note: 'Short by 360, with 360 more on the way. The factory district takes most of the patrols.', units: [{ name: 'Stormtroopers', count: 1700 }, { name: 'Walker crews', count: 340 }, { name: 'Scout troopers', count: 200 }], lane: 'Hydian Way', days: 4 },
  { id: 'ferrix', code: 'GAR-FRX', name: 'Ferrix', sector: 'Morlana sector', ring: 'Outer Rim', angle: 165, garrison: 'Ferrix Foundry Post', commander: 'Captain Jon Calder', troopers: 410, needed: 600, status: 'danger', note: 'Unrest at the foundry. Short by 190, and a riot reserve lands tomorrow.', units: [{ name: 'Stormtroopers', count: 330 }, { name: 'Riot troopers', count: 80 }], lane: 'Morlana route', days: 2 },
  { id: 'tatooine', code: 'GAR-TAT', name: 'Tatooine', sector: 'Arkanis sector', ring: 'Outer Rim', angle: 228, garrison: 'Mos Eisley Garrison', commander: 'Captain Dov Arrak', troopers: 780, needed: 900, status: 'warning', note: 'Short by 120. Sandstorms keep patrols in for days at a time.', units: [{ name: 'Sandtroopers', count: 640 }, { name: 'Dewback riders', count: 80 }, { name: 'Scout troopers', count: 60 }], lane: 'Triellus Trade Route', days: 4 },
  { id: 'scarif', code: 'GAR-SCA', name: 'Scarif', sector: 'Abrion sector', ring: 'Outer Rim', angle: 300, garrison: 'Citadel Garrison', commander: 'Commander Lyra Venn', troopers: 3100, needed: 3000, status: 'active', note: 'Fully staffed. 300 troopers finish their tour this month.', units: [{ name: 'Shoretroopers', count: 2200 }, { name: 'Stormtroopers', count: 700 }, { name: 'Walker crews', count: 200 }], lane: 'Rimma Trade Route', days: 5 },
  { id: 'endor', code: 'GAR-END', name: 'Endor', sector: 'Moddell sector', ring: 'Outer Rim', angle: 30, garrison: 'Forest Moon Outpost', commander: 'Commander Ivo Strand', troopers: 3800, needed: 4000, status: 'waiting', note: 'Short by 200, and a Star Destroyer is bringing them.', units: [{ name: 'Scout troopers', count: 1400 }, { name: 'Stormtroopers', count: 2000 }, { name: 'Walker crews', count: 400 }], lane: 'Hydian Way', days: 6 },
]

// ---- When they move ----

export type Lift = { id: string; ship: string; from: string; to: string; leaves: number; lands: number; troopers: number; what: string; urgent?: boolean }

/** Days are counted from today: -2 left two days ago, 3 lands in three days. */
export const LIFTS: Lift[] = [
  { id: 'l1', ship: 'Gozanti 7', from: 'carida', to: 'ferrix', leaves: -1, lands: 1, troopers: 120, what: 'Riot reserve', urgent: true },
  { id: 'l2', ship: 'Arquitens Vigil', from: 'carida', to: 'lothal', leaves: -2, lands: 2, troopers: 200, what: 'New stormtroopers' },
  { id: 'l3', ship: 'Relentless', from: 'carida', to: 'endor', leaves: -3, lands: 3, troopers: 200, what: 'Scouts and walker crews' },
  { id: 'l4', ship: 'Lambda 4', from: 'carida', to: 'jedha', leaves: 1, lands: 4, troopers: 150, what: 'New stormtroopers' },
  { id: 'l5', ship: 'Gozanti 3', from: 'carida', to: 'tatooine', leaves: 3, lands: 7, troopers: 120, what: 'Sandtroopers' },
  { id: 'l6', ship: 'Gozanti 12', from: 'carida', to: 'lothal', leaves: 5, lands: 9, troopers: 160, what: 'New stormtroopers' },
  { id: 'l7', ship: 'Arquitens Warden', from: 'scarif', to: 'carida', leaves: 6, lands: 11, troopers: 300, what: 'Tour ends, going home' },
  { id: 'l8', ship: 'Lambda 9', from: 'carida', to: 'kashyyyk', leaves: 8, lands: 11, troopers: 80, what: 'Scout troopers' },
  { id: 'l9', ship: 'Gozanti 2', from: 'carida', to: 'jedha', leaves: 9, lands: 12, troopers: 100, what: 'New stormtroopers' },
  { id: 'l10', ship: 'Executor\'s tender', from: 'carida', to: 'coruscant', leaves: 13, lands: 14, troopers: 400, what: 'Shock troopers' },
]

export const region = (id: string) => REGIONS.find((r) => r.id === id)!
export const inTransit = (l: Lift) => l.leaves <= 0 && l.lands > 0
export const progress = (l: Lift) => Math.min(1, Math.max(0, -l.leaves / (l.lands - l.leaves)))

const TODAY = new Date()
TODAY.setHours(0, 0, 0, 0)
export function day(n: number) {
  const d = new Date(TODAY)
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
export const when = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n < 0 ? `${-n} days ago` : `on ${day(n)}`)
const num = (n: number) => n.toLocaleString('en-GB')

// ---- Asking about a region ----

export type Reply = { q: string; text: string; region: string; topic: string }

const TOPICS: [string, string[]][] = [
  ['strength', ['many', 'strength', 'number', 'size', 'troops', 'trooper', 'troopers', 'short', 'enough', 'need', 'staffed', 'count']],
  ['arrivals', ['when', 'next', 'arrive', 'arrives', 'arriving', 'arrival', 'land', 'lands', 'soon', 'reinforcement', 'reinforcements', 'coming', 'lift', 'lifts', 'ship', 'ships', 'help']],
  ['route', ['route', 'get', 'travel', 'lane', 'long', 'far', 'journey', 'reach', 'days']],
  ['commander', ['who', 'command', 'commander', 'charge', 'leads', 'lead', 'officer', 'boss']],
  ['units', ['unit', 'units', 'stationed', 'kind', 'type', 'walker', 'walkers', 'scout', 'scouts', 'based']],
  ['situation', ['why', 'status', 'problem', 'unrest', 'strain', 'trouble', 'safe', 'situation', 'happening', 'wrong', 'ok', 'okay', 'risk']],
  ['tours', ['rotation', 'home', 'tour', 'tours', 'leave', 'leaving', 'relief']],
]

export const SUGGESTED = ['How many troopers are there?', 'When do the next troops arrive?', 'How do they get there?', 'Who is in command?', 'What units are stationed?']

/** Finds the region a question names, if it names one. */
export function named(q: string) {
  const t = q.toLowerCase()
  return REGIONS.find((r) => t.includes(r.name.toLowerCase()))
}

export function askRegion(r: Region, q: string): Reply {
  const t = q.toLowerCase().replace(/how many|how much/g, ' strength ').replace(/how long|how far|how do|how does|how will/g, ' route ')
  const words = t.match(/[a-z]+/g) ?? []
  let best = '', score = 0
  for (const [topic, keys] of TOPICS) {
    const s = words.filter((w) => keys.includes(w)).length
    if (s > score) { best = topic; score = s }
  }
  const coming = LIFTS.filter((l) => l.to === r.id && l.lands > 0).sort((a, b) => a.lands - b.lands)
  const leaving = LIFTS.filter((l) => l.from === r.id && l.to !== r.id && l.lands > 0)
  const gap = r.needed - r.troopers
  const on = coming.reduce((a, l) => a + l.troopers, 0)
  const reply = (topic: string, text: string): Reply => ({ q, text, region: r.id, topic })
  switch (best) {
    case 'strength':
      return reply(best, `${r.name} has ${num(r.troopers)} troopers and needs ${num(r.needed)}. ` + (gap > 0 ? `That is ${num(gap)} short${on ? `, and ${num(on)} more are on the way.` : ', and nothing is on the way yet.'}` : `That is ${num(-gap)} more than it needs.`))
    case 'arrivals':
      if (r.id === DEPOT) return reply(best, `Carida is where lifts leave from. ${LIFTS.filter((l) => l.from === DEPOT && l.leaves > 0).length} more leave in the next two weeks.`)
      return reply(best, coming.length ? coming.map((l) => `${l.ship} lands ${when(l.lands)} with ${num(l.troopers)} troopers (${l.what.toLowerCase()}).`).join(' ') : `Nothing is due at ${r.name} in the next two weeks. The next lift is planned when the morning report shows it running short.`)
    case 'route':
      if (r.id === DEPOT) return reply(best, 'Carida is the depot, so troopers start here. Lifts leave for every region from its yards.')
      return reply(best, `Lifts leave from Carida and take the ${r.lane}. The trip takes ${r.days} ${r.days === 1 ? 'day' : 'days'}.`)
    case 'commander':
      return reply(best, `${r.commander} commands ${r.garrison}.`)
    case 'units':
      return reply(best, `${r.garrison} has ${r.units.map((u) => `${num(u.count)} ${u.name.toLowerCase()}`).join(', ')}.`)
    case 'situation':
      return reply(best, `${STATE[r.status]}. ${r.note}`)
    case 'tours':
      return reply(best, leaving.length ? leaving.map((l) => `${num(l.troopers)} troopers finish their tour and leave on the ${l.ship} ${when(l.leaves)}.`).join(' ') : `Tours last eighteen months. Nobody at ${r.name} is due to leave in the next two weeks.`)
  }
  return reply('none', `The briefing for ${r.name} does not cover that. Ask about its troopers, units, arrivals, the route there or who is in command.`)
}
