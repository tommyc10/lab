// The assistant. It is not a language model: it reads the question for a service, a part,
// a region or a situation, and answers from the same briefings the pages use, with pictures.

import { DEPOT, LIFTS, REGIONS, STATE, TROOP_FLOW, askRegion, day, inTransit, named, region } from './deployments'
import { SERVICES, answer, type Service } from './services'
import { LINKS, SHARED, between, fallout, linksOf } from './links'

export type Block =
  | { kind: 'flow'; service: string; scenario: string }
  | { kind: 'steps'; service: string; scenario: string }
  | { kind: 'parts'; service: string; ids: string[] }
  | { kind: 'outage'; service: string; part: string }
  | { kind: 'region'; region: string }
  | { kind: 'regions'; ids: string[] }
  | { kind: 'lifts'; ids: string[] }
  | { kind: 'services' }
  | { kind: 'links'; focus?: string; link?: string; down?: string }

export type Reply = {
  text: string
  blocks: Block[]
  /** where the answer came from: a page to open */
  sources: { label: string; to: string }[]
  follow: string[]
  /** what the conversation is now about, so "what if it stops?" has an "it" */
  about: Context
}

export type Context = { service?: string; region?: string }

export const ALL = [...SERVICES, TROOP_FLOW]
export const byId = (id: string) => ALL.find((s) => s.id === id)!
export const pageOf = (id: string) => (id === 'troops' ? '/troops' : `/services/${id}`)
const num = (n: number) => n.toLocaleString('en-GB')
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

const ALIASES: Record<string, string[]> = {
  droid: ['droid check', 'droid', 'droids', 'scan', 'scans', 'scanner', 'wanted'],
  backup: ['backup call', 'backup', 'back-up', 'call for help', 'help button', 'reinforce a patrol'],
  walker: ['walker care', 'walker', 'walkers', 'at-at', 'knee', 'leg', 'repair'],
  troops: ['troop', 'troops', 'deploy', 'deployed', 'deployment', 'deployments', 'region', 'regions', 'garrisons', 'lift', 'lifts', 'ship', 'ships', 'rotation', 'tour'],
}

function serviceIn(t: string): string | undefined {
  for (const s of ALL) if (t.includes(s.name.toLowerCase())) return s.id
  let best: string | undefined, n = 0
  for (const [id, words] of Object.entries(ALIASES)) {
    const hits = words.filter((w) => new RegExp(`\\b${w}\\b`).test(t)).length
    if (hits > n) { best = id; n = hits }
  }
  return best
}

function partIn(s: Service, t: string) {
  return s.parts.find((p) => new RegExp(`\\b(${p.name}|${p.tech})\\b`, 'i').test(t))
}

const SCENARIO_WORDS: Record<string, string[]> = {
  wanted: ['wanted', 'match', 'stolen droid', 'rebel droid'], ordinary: ['ordinary', 'normal', 'usual', 'innocent'],
  link: ['link', 'signal', 'sandstorm', 'connection', 'offline', 'network'], rush: ['rush', 'busy', 'crowd', 'shift change', 'thousand'],
  near: ['close', 'nearby', 'near'], none: ['nobody', 'no one', 'none', 'every squad', 'all busy'],
  worn: ['worn', 'knee', 'fault', 'breaks'], false: ['false', 'mistake', 'warm', 'weather'],
  ship: ['new squad', 'ship out', 'ships out', 'graduate', 'academy'], help: ['help', 'unrest', 'calls for', 'riot', 'reinforcement'], home: ['tour ends', 'home', 'rotation', 'leave'],
}
function scenarioIn(s: Service, t: string) {
  return s.scenarios.find((sc) => (SCENARIO_WORDS[sc.id] ?? []).some((w) => t.includes(w)))
}

/** How to ask for each situation, so follow-up chips read as questions. */
export const ASK: Record<string, string> = {
  wanted: 'What if the droid is wanted?', ordinary: 'What happens with an ordinary droid?', link: 'What if the link drops?', rush: 'What happens in a sudden rush?',
  near: 'What if a squad is close by?', none: 'What if nobody is free?', worn: 'What if a knee is wearing out?', false: 'What about a false alarm?',
  ship: 'How does a new squad ship out?', help: 'What happens when a region calls for help?', home: 'What happens when a tour ends?',
}
const STAGE = { Live: 'live', 'Rolling out': 'rolling out', Pilot: 'in pilot' }

const HOW = /\b(how (does|do|is) .*(work|run|happen)|how .* works?|explain|walk me through|show me|overview|what is|what's|tell me about|what does .* do)\b/
const STOPS = /\b(stops?|goes down|go down|fails?|failing|breaks?|broken|offline|dies|crash(es)?|down)\b/
const PARTS = /\b(parts|components|pieces|made of|built from|architecture)\b/
const STATUS = /\b(status|live|rolled|rolling|rollout|launch|available|pilot|who owns|owner)\b/
const LIST = /\b(what services|which services|all services|list|every service|what can you|services are there|what do you know)\b/
const SHORT = /\b(short|strain|struggling|trouble|need help|needs help|understaffed|worst|weakest|which regions|at risk)\b/
const LIFT = /\b(lifts?|ships?|schedule|in transit|this week|moving|arriv\w*|transports?|next (week|few days))\b/
const TOTAL = /\b(how many troopers|total|altogether|in all)\b/

const WIDE = /\b(every|all|regions|which|overall|this week|anywhere)\b/

const CONNECT = /\b(connect\w*|depend\w*|talks? to|works? with|working with|other services|rel(y|ies) on|linked|feeds?|sends?|knock-on|affect\w*)\b/
const IT = /\b(it|its|this service)\b/

/** Every service named in the question, in the order they appear. */
function servicesIn(t: string) {
  const at = (id: string) => {
    const s = ALL.find((x) => x.id === id)!
    const hits = [s.name.toLowerCase(), ...ALIASES[id]].map((w) => t.search(new RegExp(`\\b${w}\\b`))).filter((i) => i >= 0)
    return hits.length ? Math.min(...hits) : -1
  }
  return ALL.map((s) => ({ id: s.id, i: at(s.id) })).filter((x) => x.i >= 0).sort((a, b) => a.i - b.i).map((x) => x.id)
}

function connections(t: string, ctx: Context, scope?: string): Reply | undefined {
  const shared = SHARED.find((s) => t.includes(s.name.toLowerCase()))
  if (shared) return sharedReply(shared.id)
  const named = servicesIn(t)
  const it = named[0] ?? (IT.test(t) ? ctx.service ?? scope : undefined)
  const anyPart = ALL.some((s) => partIn(s, t))
  const whole = /\b(droid check|backup call|walker care|troop deployments|the service)\b/.test(t) || IT.test(t)
  if (STOPS.test(t) && !anyPart && it && whole) return downReply(it)
  if (!CONNECT.test(t)) return undefined
  if (named.length >= 2) return pairReply(named[0], named[1])
  if (it) return linksReply(it)
  return mapReply()
}

const ASK_LINK = (l: (typeof LINKS)[number]) => `What does ${byId(l.from).name} send to ${byId(l.to).name}?`
const ASK_SVC = (id: string) => `How does ${byId(id).name} work with other services?`
const ASK_DOWN = (id: string) => `What happens to the other services if ${byId(id).name} stops?`
const MAP_SRC = { label: 'How the services connect', to: '/connections' }
const partOf = (sid: string, pid: string) => (byId(sid).parts.find((p) => p.id === pid)?.name ?? pid).toLowerCase()

function mapReply(): Reply {
  const hub = ALL.map((s) => ({ s, n: linksOf(s.id).length })).sort((a, b) => b.n - a.n)[0].s
  const into = LINKS.filter((l) => l.to === hub.id).map((l) => byId(l.from).name)
  return {
    text: `The ${ALL.length} services hand work to each other along ${LINKS.length} links. ${hub.name} sits in the middle: ${list([...new Set(into)])} all send it something. Underneath, every service runs on the ${SHARED[0].name.toLowerCase()}. Pick a line on the map to see what travels along it.`,
    blocks: [{ kind: 'links' }],
    sources: [MAP_SRC],
    follow: [ASK_SVC('droid'), ASK_DOWN(hub.id), `What is the ${SHARED[0].name.toLowerCase()}?`],
    about: {},
  }
}

function linksReply(id: string): Reply {
  const s = byId(id)
  const out = LINKS.filter((l) => l.from === id), inn = LINKS.filter((l) => l.to === id)
  const uses = SHARED.filter((x) => x.users.includes(id)).map((x) => `the ${x.name.toLowerCase()}`)
  const parts = [
    out.length ? `${s.name} sends ${list(out.map((l) => `“${l.sends}” to ${byId(l.to).name}`))}` : `${s.name} does not send anything to another service`,
    inn.length ? `${out.length ? 'and gets' : 'but it gets'} ${list(inn.map((l) => `“${l.sends}” from ${byId(l.from).name}`))}.` : '.',
  ]
  const first = out[0] ?? inn[0]
  return {
    text: `${parts[0]} ${parts[1]}`.replace(' .', '.') + (first ? ` ${first.why}` : '') + (uses.length ? ` It also runs on ${list(uses)}.` : ''),
    blocks: [{ kind: 'links', focus: id }],
    sources: [MAP_SRC, { label: `${s.name} briefing`, to: pageOf(id) }],
    follow: [...linksOf(id).filter((l) => l !== first).slice(0, 2).map(ASK_LINK), ASK_DOWN(id)],
    about: { service: id },
  }
}

function pairReply(a: string, b: string): Reply {
  const ls = between(a, b)
  if (!ls.length) {
    const via = LINKS.filter((l) => l.to === a || l.from === a).map((l) => (l.from === a ? l.to : l.from)).find((x) => between(x, b).length)
    return {
      text: `${byId(a).name} and ${byId(b).name} do not talk to each other directly.` + (via ? ` They meet through ${byId(via).name}, which both of them deal with.` : '') + ' Here is everything they each connect to.',
      blocks: [{ kind: 'links', focus: a }],
      sources: [MAP_SRC],
      follow: [ASK_SVC(a), ASK_SVC(b), 'How do all the services connect?'],
      about: { service: a },
    }
  }
  return {
    text: ls.map((l) => `${byId(l.from).name}'s ${partOf(l.from, l.fromPart)} sends “${l.sends}” to the ${partOf(l.to, l.toPart)} in ${byId(l.to).name}. ${l.why} It happens ${l.often[0].toLowerCase()}${l.often.slice(1)}. If the link breaks: ${l.broken[0].toLowerCase()}${l.broken.slice(1)}`).join(' '),
    blocks: [{ kind: 'links', link: ls[0].id }],
    sources: [MAP_SRC, { label: byId(ls[0].from).name, to: pageOf(ls[0].from) }, { label: byId(ls[0].to).name, to: pageOf(ls[0].to) }],
    follow: [ASK_DOWN(ls[0].to), ASK_DOWN(ls[0].from), 'How do all the services connect?'],
    about: { service: ls[0].to },
  }
}

function downReply(id: string): Reply {
  const s = byId(id), ls = linksOf(id)
  const users = SHARED.filter((x) => x.users.includes(id))
  return {
    text: `If ${s.name} stops, ${ls.length} ${ls.length === 1 ? 'link breaks' : 'links break'}, but no other service stops with it. ` +
      fallout(id).map((f) => `${byId(f.other).name} ${f.verb} “${f.link.sends}”: ${f.text[0].toLowerCase()}${f.text.slice(1)}`).join(' ') +
      (users.length ? ` The ${list(users.map((u) => u.name.toLowerCase()))} ${users.length > 1 ? 'keep' : 'keeps'} running for everyone else.` : ''),
    blocks: [{ kind: 'links', focus: id, down: id }],
    sources: [MAP_SRC, { label: `${s.name} briefing`, to: pageOf(id) }],
    follow: [ASK_SVC(id), ...[...new Set(ls.map((l) => (l.from === id ? l.to : l.from)))].slice(0, 2).map(ASK_DOWN)],
    about: { service: id },
  }
}

function sharedReply(id: string): Reply {
  const x = SHARED.find((s) => s.id === id)!
  return {
    text: `The ${x.name.toLowerCase()} is not a service of its own: ${x.owner} runs it, and ${list(x.users.map((u) => byId(u).name))} all lean on it. ${x.does}`,
    blocks: [{ kind: 'links' }],
    sources: [MAP_SRC],
    follow: [...x.users.slice(0, 2).map(ASK_SVC), 'How do all the services connect?'],
    about: {},
  }
}

export function think(q: string, ctx: Context, scope?: string): Reply {
  const t = q.toLowerCase()
  const c = connections(t, ctx, scope)
  if (c) return c
  if (LIST.test(t)) return services()
  const r = named(q)
  if (r) return regionReply(r.id, q)
  let sid = serviceIn(t) ?? scope
  if (!sid && (SHORT.test(t) || LIFT.test(t) || TOTAL.test(t))) sid = 'troops'
  // A follow-up about the region we were just talking about.
  if ((!sid || sid === 'troops') && ctx.region && !WIDE.test(t) && !SHORT.test(t) && !TOTAL.test(t) && !HOW.test(t)) return regionReply(ctx.region, q)
  if (!sid) sid = SERVICES.find((s) => partIn(s, t))?.id ?? ctx.service
  if (sid === 'troops') return troops(q, t)
  if (sid) return service(byId(sid), q, t)
  return {
    text: 'I could not match that to a service or a region. I can explain how any service works, what happens when one of its parts stops, and where troopers are and where they go next.',
    blocks: [], sources: [], about: ctx,
    follow: ['What services are there?', 'How does Droid Check work?', 'Which regions are running short?'],
  }
}

function services(): Reply {
  return {
    text: `There are ${SERVICES.length} services, plus troop deployments. ${list(SERVICES.map((s) => `${s.name} is ${STAGE[s.stage]}`))}. Open one to see it, or ask me how it works.`,
    blocks: [{ kind: 'services' }],
    sources: [{ label: 'All services', to: '/services' }],
    follow: ALL.slice(0, 3).map((s) => `How does ${s.name} work?`),
    about: {},
  }
}

function service(s: Service, q: string, t: string): Reply {
  const src = [{ label: `${s.name} briefing`, to: pageOf(s.id) }]
  const others = s.scenarios.slice(1).map((sc) => ASK[sc.id])
  const part = partIn(s, t)
  const sc = scenarioIn(s, t)

  if (STATUS.test(t) && !HOW.test(t)) {
    return { text: `${s.name} is ${s.rollout[0].toLowerCase()}${s.rollout.slice(1)}. ${s.owner} runs it.`, blocks: [], sources: src, follow: [`How does ${s.name} work?`], about: { service: s.id } }
  }
  if (part && STOPS.test(t)) {
    const hit = s.parts.filter((p) => part.stops.includes(p.id)).map((p) => p.name)
    return {
      text: `If the ${part.name.toLowerCase()} stops: ${part.down}` + (hit.length ? ` Until it is back, the ${list(hit.map((x) => x.toLowerCase()))} ${hit.length > 1 ? 'wait' : 'waits'} too.` : ' Nothing else has to stop with it.'),
      blocks: [{ kind: 'outage', service: s.id, part: part.id }],
      sources: [...src, { label: part.name, to: `${pageOf(s.id)}#parts` }],
      follow: [...s.parts.filter((p) => p.id !== part.id && !part.stops.includes(p.id)).slice(0, 2).map((p) => `What if the ${p.name.toLowerCase()} stops?`), `How does ${s.name} work?`],
      about: { service: s.id },
    }
  }
  if (sc && sc !== s.scenarios[0]) {
    return {
      text: `${sc.name}. ${sc.end} Here it is, one step at a time.`,
      blocks: [{ kind: 'flow', service: s.id, scenario: sc.id }, { kind: 'steps', service: s.id, scenario: sc.id }],
      sources: src, follow: [`How does ${s.name} work normally?`, ...others.filter((o) => o !== ASK[sc.id]).slice(0, 2)], about: { service: s.id },
    }
  }
  if (PARTS.test(t)) {
    return {
      text: `${s.name} has ${s.parts.length} parts, each with one job: ${list(s.parts.map((p) => p.name.toLowerCase()))}.`,
      blocks: [{ kind: 'parts', service: s.id, ids: s.parts.map((p) => p.id) }],
      sources: src, follow: s.parts.slice(1, 3).map((p) => `What if the ${p.name.toLowerCase()} stops?`), about: { service: s.id },
    }
  }
  const a = answer(s, q)
  const miss = a.text.startsWith('The briefing for')
  if (HOW.test(t) || sc || (miss && serviceIn(t) === s.id)) {
    const first = s.scenarios[0]
    return {
      text: `${s.pitch} Here is ${first.name.toLowerCase()} going through it, from start to finish. Drag the chart to look around, or click a part.`,
      blocks: [{ kind: 'flow', service: s.id, scenario: first.id }, { kind: 'steps', service: s.id, scenario: first.id }],
      sources: src, follow: [...others.slice(0, 2), 'Which parts does it use?'], about: { service: s.id },
    }
  }
  if (miss) {
    return { text: `The ${s.name} briefing does not cover that. Try asking how it works, what one of its parts does, or what happens when something stops.`, blocks: [], sources: src, follow: [`How does ${s.name} work?`, ...s.questions.slice(0, 2).map((x) => x.q)], about: { service: s.id } }
  }
  return {
    text: a.text,
    blocks: a.parts.length ? [{ kind: 'parts', service: s.id, ids: a.parts.slice(0, 3) }] : [],
    sources: src,
    follow: s.questions.filter((x) => x.q !== a.q).slice(0, 3).map((x) => x.q),
    about: { service: s.id },
  }
}

function regionReply(id: string, q: string): Reply {
  const r = region(id)
  const a = askRegion(r, q)
  const blocks: Block[] = [{ kind: 'region', region: id }]
  if (a.topic === 'arrivals') {
    const ids = LIFTS.filter((l) => (l.to === id || l.from === id) && l.lands > 0).map((l) => l.id)
    if (ids.length) blocks.push({ kind: 'lifts', ids })
  }
  return {
    text: a.text, blocks,
    sources: [{ label: 'Troop deployments', to: '/troops' }, { label: r.name, to: '/troops#regions' }],
    follow: regionQs(r.name).filter((x) => askRegion(r, x).topic !== a.topic).slice(0, 3),
    about: { region: id, service: 'troops' },
  }
}

const regionQs = (n: string) => [`How many troopers are on ${n}?`, `When do the next troops arrive on ${n}?`, `How do troops get to ${n}?`, `Who is in command on ${n}?`, `What units are on ${n}?`]

function troops(q: string, t: string): Reply {
  const src = [{ label: 'Troop deployments', to: '/troops' }]
  if (SHORT.test(t)) {
    const bad = REGIONS.filter((r) => r.needed > r.troopers).sort((a, b) => (b.needed - b.troopers) / b.needed - (a.needed - a.troopers) / a.needed)
    const worst = bad[0]
    return {
      text: `${bad.length} regions have fewer troopers than they need. ${worst.name} is the worst: ${STATE[worst.status].toLowerCase()}, ${num(worst.needed - worst.troopers)} short of ${num(worst.needed)}. ` +
        bad.slice(1).map((r) => `${r.name} is ${num(r.needed - r.troopers)} short`).join(', ') + '.',
      blocks: [{ kind: 'regions', ids: bad.map((r) => r.id) }],
      sources: src, follow: [`When does help reach ${worst.name}?`, 'Show me every lift this week', `Who commands ${bad[1].name}?`], about: { service: 'troops' },
    }
  }
  if (LIFT.test(t)) {
    const soon = LIFTS.filter((l) => l.lands > 0 && l.leaves <= 7).sort((a, b) => a.lands - b.lands)
    const moving = soon.filter(inTransit)
    return {
      text: `${moving.length} lifts are in transit now, carrying ${num(moving.reduce((a, l) => a + l.troopers, 0))} troopers. ${soon.length - moving.length} more leave in the next week. The first to land is the ${soon[0].ship} at ${region(soon[0].to).name}, on ${day(soon[0].lands)}.`,
      blocks: [{ kind: 'lifts', ids: soon.map((l) => l.id) }],
      sources: [...src, { label: 'Schedule', to: '/troops#schedule' }],
      follow: ['Which regions are running short?', `What is happening on ${region(soon[0].to).name}?`], about: { service: 'troops' },
    }
  }
  if (TOTAL.test(t)) {
    const all = REGIONS.reduce((a, r) => a + r.troopers, 0), need = REGIONS.reduce((a, r) => a + r.needed, 0)
    return {
      text: `${num(all)} troopers across ${REGIONS.length} regions, against ${num(need)} needed. The most are on Coruscant (${num(region('coruscant').troopers)}), and every new one trains on Carida.`,
      blocks: [{ kind: 'regions', ids: [...REGIONS].sort((a, b) => b.troopers - a.troopers).map((r) => r.id) }],
      sources: src, follow: ['Which regions are running short?', 'How do troopers get deployed?'], about: { service: 'troops' },
    }
  }
  return {
    text: 'Every trooper takes the same path: twelve weeks at the academy on Carida, then the depot, a lift along the hyperspace lanes, and a garrison. Sector Command decides where each squad goes from the strength report every garrison sends each morning.',
    blocks: [{ kind: 'flow', service: 'troops', scenario: 'ship' }],
    sources: src, follow: ['What happens when a region calls for help?', 'Which regions are running short?', 'Show me every lift this week'], about: { service: 'troops' },
  }
}

/** For the empty chat: questions that show off each kind of answer. */
export const STARTERS = [
  { q: 'How does Droid Check work?', hint: 'Watch a scan go through the service' },
  { q: 'What happens if the relay stops on Backup Call?', hint: 'What breaks, and what keeps going' },
  { q: 'Which regions are running short?', hint: 'Troopers needed, by region' },
  { q: 'How does Droid Check work with other services?', hint: 'What it hands over, and to whom' },
]

export const thinking = (q: string, ctx: Context, scope?: string) => {
  const r = named(q), s = serviceIn(q.toLowerCase()) ?? scope ?? ctx.service
  if (CONNECT.test(q.toLowerCase())) return 'Tracing the links between services'
  if (r) return `Checking the ${r.name} garrison report`
  if (s === 'troops' || (!s && ctx.region)) return 'Reading the morning strength reports'
  if (s) return `Reading the ${byId(s).name} briefing`
  return 'Reading the briefings'
}

export { DEPOT }
