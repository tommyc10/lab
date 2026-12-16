import { ArrowRight, ArrowUpRight, MessageSquare, Power } from 'lucide-react'
import { useId, useState } from 'react'
import { ALL, byId, pageOf } from './brain'
import { ask, newChat } from './chats'
import { LINKS, SHARED, SOON, SOON_LINKS, fallout, linksOf, type Link as Hop } from './links'
import { Link, go } from './router'
import './connect.css'

// A radius map of the services, drawn like the galaxy map on the troops page.
// The rings are how far along each service is: the shared systems sit in the middle,
// then live services, then rolling out, pilot and planned. The lines are what they hand each other.

export type Pick = { kind: 'service' | 'link' | 'shared' | 'soon'; id: string } | null

type Ring = 'Shared' | 'Live' | 'Rolling out' | 'Pilot' | 'Planned'
const RINGS: Ring[] = ['Shared', 'Live', 'Rolling out', 'Pilot', 'Planned']
const RADIUS: Record<Ring, number> = { Shared: 72, Live: 132, 'Rolling out': 186, Pilot: 240, Planned: 292 }
const ANGLE: Record<string, number> = { backup: 196, troops: 328, droid: 262, walker: 78, ration: 6, medbay: 150, passoffice: 228 }
const STAGE_STATUS = { Live: 'active', 'Rolling out': 'waiting', Pilot: 'inactive' } as const

type P = { x: number; y: number }
const polar = (ring: Ring, deg: number): P => ({ x: RADIUS[ring] * Math.cos((deg * Math.PI) / 180), y: RADIUS[ring] * Math.sin((deg * Math.PI) / 180) })
const AT: Record<string, P> = {
  ...Object.fromEntries(ALL.map((s) => [s.id, polar(s.stage, ANGLE[s.id])])),
  ...Object.fromEntries(SOON.map((s) => [s.id, polar('Planned', ANGLE[s.id])])),
  mesh: { x: -14, y: -16 }, passes: { x: 18, y: 26 },
}

/** Lines bow away from the middle, so they go round the shared systems; a pair going both ways splits apart. */
function curve(a: P, b: P, split = 22) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, len = Math.hypot(b.x - a.x, b.y - a.y)
  const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len
  // Push the bend out past the shared ring, so no line crosses the middle.
  const m = Math.hypot(mx, my) || 1, out = Math.max(m * 1.2, RADIUS.Shared + 52)
  const c = { x: (mx / m) * out + nx * split, y: (my / m) * out + ny * split }
  // Stop short of the dots at both ends.
  const trim = (p: P, toward: P, by: number) => { const d = Math.hypot(toward.x - p.x, toward.y - p.y); return { x: p.x + ((toward.x - p.x) / d) * by, y: p.y + ((toward.y - p.y) / d) * by } }
  const p0 = trim(a, c, 12), p2 = trim(b, c, 15)
  const at = (t: number) => { const u = 1 - t; return { x: u * u * p0.x + 2 * u * t * c.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * c.y + t * t * p2.y } }
  return { d: `M${p0.x} ${p0.y}Q${c.x} ${c.y} ${p2.x} ${p2.y}`, at }
}
const twoWay = (l: { from: string; to: string }) => LINKS.some((x) => x.from === l.to && x.to === l.from)
const GEO = Object.fromEntries([...LINKS, ...SOON_LINKS].map((l) => [l.id, curve(AT[l.from], AT[l.to], twoWay(l) ? 52 : 22)]))
/** Ring names sit on the lower left, where no lines run. */
const RING_AT = (r: Ring) => polar(r, 128)
const size = (id: string) => 7 + linksOf(id).length * 3.2
const tagW = (s: string) => s.length * 6.3 + 20

/** Put each label on its line, sliding it along until it clears the labels and dots already placed. */
function placeTags(ls: Hop[]) {
  const taken: { x: number; y: number; w: number; h: number }[] = Object.values(AT).map((p) => ({ x: p.x, y: p.y, w: 20, h: 20 }))
  const hits = (b: { x: number; y: number; w: number; h: number }) => taken.some((o) => Math.abs(o.x - b.x) * 2 < o.w + b.w + 6 && Math.abs(o.y - b.y) * 2 < o.h + b.h + 4)
  const out: Record<string, P> = {}
  for (const l of ls) {
    const w = tagW(l.sends)
    const tries = [0.5, 0.4, 0.6, 0.32, 0.68, 0.25, 0.75].map((t) => ({ ...GEO[l.id].at(t), w, h: 22 }))
    const b = tries.find((x) => !hits(x)) ?? tries[0]
    taken.push(b); out[l.id] = b
  }
  return out
}
const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function ConnectMap({ pick, onPick, down, label }: { pick: Pick; onPick: (p: Pick) => void; down?: string; label: string }) {
  const uid = useId().replace(/:/g, '')
  const [hover, setHover] = useState<Pick>(null)
  const lit = hover ?? pick
  // A service lights its own lines; a line lights its two ends; a shared system lights everything on it.
  const on = new Set<string>()
  if (lit?.kind === 'service') { on.add(lit.id); linksOf(lit.id).forEach((l) => on.add(l.id).add(l.from).add(l.to)) }
  if (lit?.kind === 'link') { const l = LINKS.find((x) => x.id === lit.id)!; on.add(l.id).add(l.from).add(l.to) }
  if (lit?.kind === 'shared') { on.add(lit.id); SHARED.find((s) => s.id === lit.id)!.users.forEach((u) => on.add(u)) }
  if (lit?.kind === 'soon') { on.add(lit.id); SOON_LINKS.filter((l) => l.from === lit.id || l.to === lit.id).forEach((l) => on.add(l.id).add(l.from).add(l.to)) }
  const touched = new Set(down ? linksOf(down).flatMap((l) => [l.from, l.to]) : [])
  const state = (id: string) => (!down ? undefined : id === down ? 'down' : touched.has(id) ? 'wait' : 'ok')
  const press = (p: NonNullable<Pick>) => ({
    role: 'button', tabIndex: 0,
    onClick: () => onPick(p),
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(p) } },
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') setHover(p) },
    onPointerLeave: () => setHover(null),
  })
  const isPicked = (kind: string, id: string) => pick?.kind === kind && pick.id === id
  const sharedLit = lit?.kind === 'shared' ? SHARED.find((s) => s.id === lit.id) : undefined
  const moving = !still()
  const shownLinks = LINKS.filter((l) => down ? l.from === down || l.to === down : on.has(l.id))
  const tags = placeTags(shownLinks)

  return (
    <div className="c-map">
      <svg viewBox="-350 -330 700 660" style={{ '--vw': 700 } as React.CSSProperties} role="group" aria-label={label} data-lit={(!!lit && !down) || undefined} data-down={down || undefined}>
        <defs>
          <marker id={`${uid}-a`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M1 1.5 8 5 1 8.5" className="c-arrow" />
          </marker>
        </defs>

        {[...RINGS].reverse().map((r) => <circle key={r} className="c-ring" data-core={r === 'Shared' || undefined} r={RADIUS[r]} />)}
        {RINGS.map((r) => { const p = RING_AT(r); return <text key={r} className="c-ring-name" data-core={r === 'Shared' || undefined} x={p.x} y={p.y + 4}>{r === 'Shared' ? 'Shared' : r}</text> })}

        {sharedLit?.users.map((u) => <path key={u} className="c-tie" d={`M${AT[sharedLit.id].x} ${AT[sharedLit.id].y}L${AT[u].x} ${AT[u].y}`} />)}

        {SOON_LINKS.map((l) => <path key={l.id} className="c-lane" data-soon data-on={on.has(l.id) || undefined} d={GEO[l.id].d} />)}
        {LINKS.map((l) => {
          const cut = !!down && (l.from === down || l.to === down)
          return <path key={l.id} className="c-lane" data-on={on.has(l.id) || undefined} data-cut={cut || undefined} d={GEO[l.id].d} />
        })}
        {/* The lit lines are drawn again on top, solid, with an arrow and something travelling along them. */}
        {shownLinks.map((l) => {
          const cut = !!down
          return (
            <g key={`${l.id}-${lit?.id ?? ''}-${down ?? ''}`} className="c-flow" data-cut={cut || undefined}>
              <path className="c-line" d={GEO[l.id].d} pathLength={cut ? undefined : 1} markerEnd={`url(#${uid}-a)`} />
              {moving && !cut && (
                <circle className="c-packet" r={3}>
                  <animateMotion dur="2.4s" begin="0.4s" repeatCount="indefinite" path={GEO[l.id].d} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.45 0 0.25 1" />
                </circle>
              )}
            </g>
          )
        })}

        {SHARED.map((s) => {
          const p = AT[s.id]
          return (
            <g key={s.id} className="c-dot c-core" data-on={on.has(s.id) || undefined} transform={`translate(${p.x} ${p.y})`} {...press({ kind: 'shared', id: s.id })}
              aria-pressed={isPicked('shared', s.id)} aria-label={`${s.name}, shared by ${s.users.length} services`}>
              <circle className="c-hit" r={16} />
              <rect className="c-pin" x={-4.5} y={-4.5} width={9} height={9} rx={2} transform="rotate(45)" />
              <text className="c-name" x={10} y={4}>{s.name}</text>
            </g>
          )
        })}

        {SOON.map((s) => {
          const p = AT[s.id], right = p.x >= -10
          return (
            <g key={s.id} className="c-dot" data-soon data-on={on.has(s.id) || undefined} transform={`translate(${p.x} ${p.y})`} {...press({ kind: 'soon', id: s.id })}
              aria-pressed={isPicked('soon', s.id)} aria-label={`${s.name}, planned for ${s.when}`}>
              <circle className="c-hit" r={18} />
              <circle className="c-pin" r={4.5} />
              <text className="c-name" x={right ? 11 : -11} y={-2} textAnchor={right ? 'start' : 'end'}>{s.name}</text>
              <text className="c-sub" x={right ? 11 : -11} y={12} textAnchor={right ? 'start' : 'end'}>{s.when}</text>
            </g>
          )
        })}

        {ALL.map((s) => {
          const p = AT[s.id], r = size(s.id), right = p.x >= -10, st = state(s.id), n = linksOf(s.id).length
          return (
            <g key={s.id} className="c-dot" data-on={on.has(s.id) || undefined} data-state={st} transform={`translate(${p.x} ${p.y})`} {...press({ kind: 'service', id: s.id })}
              aria-pressed={isPicked('service', s.id)} aria-label={`${s.name}: ${s.stage}, ${n} links`}>
              {st === 'down' && <circle className="c-pulse" r={r} />}
              <circle className="c-hit" r={Math.max(r, 18)} />
              <circle className="c-disc" r={r} />
              <circle className="c-pin" r={4.5} data-status={st === 'down' ? 'danger' : st === 'wait' ? 'warning' : STAGE_STATUS[s.stage]} />
              <text className="c-name" x={right ? r + 7 : -r - 7} y={-2} textAnchor={right ? 'start' : 'end'}>{s.name}</text>
              <text className="c-sub" x={right ? r + 7 : -r - 7} y={12} textAnchor={right ? 'start' : 'end'}>{st === 'down' ? 'Stopped' : st === 'wait' ? 'Works around it' : `${n} links`}</text>
            </g>
          )
        })}

        {/* Labels last, so they sit above the dots they pass. */}
        {shownLinks.map((l) => {
          const mid = tags[l.id], w = tagW(l.sends)
          return (
            <g key={l.id} className="c-tag" data-cut={(!!down) || undefined} transform={`translate(${mid.x} ${mid.y})`} {...press({ kind: 'link', id: l.id })}
              aria-pressed={isPicked('link', l.id)} aria-label={`${byId(l.from).name} sends ${byId(l.to).name}: ${l.sends}`}>
              <rect x={-w / 2} y={-11} width={w} height={22} rx={11} />
              <text y={4}>{l.sends}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function Legend() {
  return (
    <ul className="legend bs-meta c-legend">
      <li><span className="bs-dot" data-status="active" />Live</li>
      <li><span className="bs-dot" data-status="waiting" />Rolling out</li>
      <li><span className="bs-dot" data-status="inactive" />Pilot</li>
      <li><span className="c-key-soon" />Planned</li>
      <li><span className="c-key-core" />Shared system</li>
      <li><span className="c-key-line" />Sends work to</li>
    </ul>
  )
}

const start = (q: string) => { const c = newChat(); ask(c.id, q); go(`/chat/${c.id}`) }
export const askLink = (l: Hop) => `What does ${byId(l.from).name} send to ${byId(l.to).name}?`
export const askService = (id: string) => `How does ${byId(id).name} work with other services?`
export const askDown = (id: string) => `What happens to the other services if ${byId(id).name} stops?`
const partName = (sid: string, pid: string) => byId(sid).parts.find((p) => p.id === pid)?.name ?? pid

function LinkDetail({ l, pick }: { l: Hop; pick: (p: Pick) => void }) {
  return (
    <>
      <div className="panel-top"><span className="bs-pill" data-status="active">{l.often}</span></div>
      <h3 className="bs-chapter">{l.sends}</h3>
      <p className="bs-meta c-route">
        <button className="bs-link" onClick={() => pick({ kind: 'service', id: l.from })}>{byId(l.from).name}</button>
        <span>{partName(l.from, l.fromPart).toLowerCase()}</span><ArrowRight size={12} />
        <button className="bs-link" onClick={() => pick({ kind: 'service', id: l.to })}>{byId(l.to).name}</button>
        <span>{partName(l.to, l.toPart).toLowerCase()}</span>
      </p>
      <p className="bs-body">{l.why}</p>
      <dl className="c-facts">
        <div><dt>If the link breaks</dt><dd>{l.broken}</dd></div>
        <div><dt>If {byId(l.from).name} stops</dt><dd>{l.quiet}</dd></div>
        <div><dt>If {byId(l.to).name} stops</dt><dd>{l.stuck}</dd></div>
      </dl>
      <div className="c-acts"><button className="bs-btn" data-size="sm" onClick={() => start(askLink(l))}><MessageSquare />Ask about this</button></div>
    </>
  )
}

function ServiceDetail({ id, pick, down, setDown }: { id: string; pick: (p: Pick) => void; down: boolean; setDown: (d: boolean) => void }) {
  const s = byId(id)
  const out = LINKS.filter((l) => l.from === id), inn = LINKS.filter((l) => l.to === id)
  const row = (l: Hop, other: string, dir: string) => (
    <li key={l.id}><button onClick={() => pick({ kind: 'link', id: l.id })}><span><b>{l.sends}</b><span className="bs-meta">{dir} {byId(other).name}</span></span><ArrowRight size={13} /></button></li>
  )
  return (
    <>
      <div className="panel-top">
        <span className="bs-pill" data-status={down ? 'danger' : STAGE_STATUS[s.stage]}>{down ? 'Stopped' : s.stage}</span>
        <span className="bs-meta">{s.owner}</span>
      </div>
      <h3 className="bs-chapter">{s.name}</h3>
      {down ? (
        <>
          <p className="bs-body">If {s.name} stops, {fallout(id).length} links break and no other service stops with it. Here is what each one does until it is back.</p>
          <ul className="c-fall">
            {fallout(id).map((f) => <li key={f.link.id}><span className="bs-dot" data-status="warning" /><div><b>{byId(f.other).name}</b><span className="bs-meta"> {f.verb} “{f.link.sends}”</span><p>{f.text}</p></div></li>)}
          </ul>
        </>
      ) : (
        <>
          <p className="bs-body">{s.pitch}</p>
          <ul className="c-rows">{out.map((l) => row(l, l.to, 'to'))}{inn.map((l) => row(l, l.from, 'from'))}</ul>
        </>
      )}
      <div className="c-acts">
        <button className="bs-btn" data-size="sm" data-variant={down ? 'primary' : undefined} aria-pressed={down} onClick={() => setDown(!down)}><Power />{down ? 'Bring it back' : 'What if it stops?'}</button>
        <button className="bs-btn" data-size="sm" data-variant="ghost" onClick={() => start(down ? askDown(id) : askService(id))}><MessageSquare />Ask</button>
        <Link className="bs-link" to={pageOf(id)}>Open<ArrowUpRight size={13} /></Link>
      </div>
    </>
  )
}

/** The page: the radius map, with a panel beside it for whatever is picked. */
export function ConnectPage() {
  const [pick, setPickRaw] = useState<Pick>({ kind: 'service', id: 'backup' })
  const [down, setDown] = useState(false)
  const setPick = (p: Pick) => { if (p) { setPickRaw(p); if (p.kind !== 'service') setDown(false) } }
  const link = pick?.kind === 'link' ? LINKS.find((l) => l.id === pick.id) : undefined
  const shared = pick?.kind === 'shared' ? SHARED.find((s) => s.id === pick.id) : undefined
  const soon = pick?.kind === 'soon' ? SOON.find((s) => s.id === pick.id) : undefined
  return (
    <>
      <section className="hub-hero c-hero">
        <div className="wrap">
          <p className="label">Imperial Army · Digital Services</p>
          <h1 className="bs-hero">How the services connect.</h1>
          <p className="bs-lead">Each ring is how far along a service is. Each line is work one service hands another. Pick a dot or a line to see what passes along it, and what happens when it breaks.</p>
        </div>
      </section>
      <section className="c-stage">
        <div className="wrap">
          <div className="atlas">
            <div className="map-wrap">
              <ConnectMap pick={pick} onPick={setPick} down={down && pick?.kind === 'service' ? pick.id : undefined} label="Radius map of how the services connect" />
              <Legend />
            </div>
            <aside className="panel bs-card c-panel" data-lead aria-live="polite">
              <div className="panel-in" key={pick ? pick.kind + pick.id + down : 'none'}>
                {link && <LinkDetail l={link} pick={setPick} />}
                {pick?.kind === 'service' && <ServiceDetail id={pick.id} pick={setPick} down={down} setDown={setDown} />}
                {shared && (
                  <>
                    <div className="panel-top"><span className="bs-pill">Shared system</span><span className="bs-meta">{shared.owner}</span></div>
                    <h3 className="bs-chapter">{shared.name}</h3>
                    <p className="bs-body">{shared.does}</p>
                    <dl className="c-facts"><div><dt>Used by</dt><dd>{shared.users.map((u) => byId(u).name).join(', ')}</dd></div></dl>
                  </>
                )}
                {soon && (
                  <>
                    <div className="panel-top"><span className="bs-pill">Planned</span><span className="bs-meta">{soon.when}</span></div>
                    <h3 className="bs-chapter">{soon.name}</h3>
                    <p className="bs-body">{soon.pitch}</p>
                    <dl className="c-facts">
                      {SOON_LINKS.filter((l) => l.from === soon.id || l.to === soon.id).map((l) => {
                        const other = l.from === soon.id ? l.to : l.from
                        return <div key={l.id}><dt>{l.from === soon.id ? 'Will send' : 'Will get'} · {byId(other).name}</dt><dd>{l.sends}</dd></div>
                      })}
                    </dl>
                  </>
                )}
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  )
}
