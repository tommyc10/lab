import { ArrowRight, MessageSquare } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Diagram } from './chart'
import { Link, here } from './router'
import { DEPOT, LIFTS, REGIONS, RINGS, STATE, SUGGESTED, TROOP_FLOW, askRegion, day, inTransit, named, progress, region, when, type Lift, type Region, type Reply, type Ring } from './deployments'

const num = (n: number) => n.toLocaleString('en-GB')

export function Troops() {
  const [sel, setSel] = useState(() => new URLSearchParams(here().search).get('region') ?? 'lothal')
  // Arriving from a link lands on the region; it does not scroll the whole page past first.
  useEffect(() => { if (here().search.includes('region=')) document.getElementById('regions')!.scrollIntoView({ behavior: 'instant' }) }, [])
  const pick = (id: string) => {
    setSel(id)
    document.getElementById('regions')!.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  return (
    <>
      <Hero />
      <Movement />
      <Regions sel={sel} setSel={setSel} />
      <Schedule onPick={pick} />
    </>
  )
}

function Hero() {
  const all = REGIONS.reduce((a, r) => a + r.troopers, 0)
  const moving = LIFTS.filter(inTransit).reduce((a, l) => a + l.troopers, 0)
  const help = REGIONS.filter((r) => r.status === 'warning' || r.status === 'danger').length
  return (
    <section className="hero" id="top">
      <div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb"><Link to="/services">Services</Link><span aria-hidden>/</span><span aria-current="page">Troop deployments</span></nav>
        <span className="bs-badge"><span className="bs-dot" data-status="active" />Updated every morning at 06:00</span>
        <h1 className="bs-hero">Troop deployments</h1>
        <p className="bs-lead">Where every trooper is, where they go next, and how they get there. Pick a region to ask about it.</p>
        <div className="ctas">
          <a className="bs-btn" data-variant="primary" href="#regions">Find a region<ArrowRight /></a>
          <a className="bs-btn" href="#schedule">See the schedule</a>
        </div>
        <dl className="stats">
          <div><dt className="bs-stat-label">Troopers deployed</dt><dd className="bs-stat">{num(all)}</dd></div>
          <div><dt className="bs-stat-label">In transit now</dt><dd className="bs-stat">{num(moving)}</dd></div>
          <div><dt className="bs-stat-label">Regions</dt><dd className="bs-stat">{REGIONS.length}</dd></div>
          <div><dt className="bs-stat-label">Regions running short</dt><dd className="bs-stat" data-status="warning">{help}</dd></div>
        </dl>
      </div>
    </section>
  )
}

function Movement() {
  const [which, setWhich] = useState(0)
  const [step, setStep] = useState(-1)
  const story = TROOP_FLOW.scenarios[which]
  const now = story.steps[step]
  return (
    <section id="flow">
      <div className="wrap">
        <div className="head">
          <p className="label">How troopers move</p>
          <h2 className="bs-title">From the academy to a patrol, and home again.</h2>
          <p className="bs-lead">Every trooper takes the same path. Pick a situation and watch one squad go through it. Drag the chart to look around.</p>
        </div>
        <div className="bar">
          <div className="bs-segmented" role="tablist" aria-label="Situation">
            {TROOP_FLOW.scenarios.map((s, i) => <button key={s.id} className="bs-tab" role="tab" aria-selected={i === which} onClick={() => { setWhich(i); setStep(-1) }}>{s.name}</button>)}
          </div>
        </div>
        <Diagram service={TROOP_FLOW} story={story} auto tech={false} onStep={setStep} foot={52}>
          <div className="chrome caption" aria-live="polite">
            <span className="bs-id">{step >= 0 ? String(step + 1).padStart(2, '0') : '00'}</span>
            <span className="t" key={story.id + step}>{now ? now.title : 'Following one squad'}</span>
            {now?.when && <span className="when bs-meta" key={'w' + story.id + step}>{now.when}</span>}
            <span className="pips">{story.steps.map((_, i) => <i key={i} data-on={i <= step || undefined} />)}</span>
          </div>
        </Diagram>
        <p className="under bs-body">{now ? now.text : story.end}</p>
      </div>
    </section>
  )
}

// ---- Where they are ----

const RADIUS: Record<Ring, number> = { Core: 70, Colonies: 118, 'Inner Rim': 166, 'Mid Rim': 214, 'Outer Rim': 262 }
type P = { x: number; y: number }
const at = (r: Region): P => {
  const a = (r.angle * Math.PI) / 180
  return { x: RADIUS[r.ring] * Math.cos(a), y: RADIUS[r.ring] * Math.sin(a) }
}
const size = (r: Region) => 3 + Math.sqrt(r.troopers) / 6
/** Lanes bow towards the Core, the way the old trade routes run. */
const bend = (a: P, b: P): P => ({ x: (a.x + b.x) * 0.3, y: (a.y + b.y) * 0.3 })
const lane = (a: P, b: P) => { const c = bend(a, b); return `M${a.x},${a.y} Q${c.x},${c.y} ${b.x},${b.y}` }
const along = (a: P, b: P, t: number): P => {
  const c = bend(a, b), u = 1 - t
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }
}

function Regions({ sel, setSel }: { sel: string; setSel: (id: string) => void }) {
  const [reply, setReply] = useState<Reply | null>(null)
  const r = region(sel)
  function ask(q: string) {
    const target = named(q) ?? r
    setSel(target.id)
    setReply(askRegion(target, q))
  }
  return (
    <section id="regions">
      <div className="wrap">
        <div className="head">
          <p className="label">Where they are</p>
          <h2 className="bs-title">Ten regions, from the Core to the Outer Rim.</h2>
          <p className="bs-lead">Each circle is a garrison, sized by how many troopers it holds. Pick one to see what is stationed there, how troopers get there and when the next ones land.</p>
        </div>
        <div className="atlas">
          <div className="map-wrap">
            <Galaxy sel={sel} onPick={(id) => { setSel(id); setReply(null) }} />
            <ul className="legend bs-meta">
              {(['active', 'waiting', 'warning', 'danger'] as const).map((s) => <li key={s}><span className="bs-dot" data-status={s} />{STATE[s]}</li>)}
              <li><span className="ship-key" />Lift in transit</li>
            </ul>
          </div>
          <RegionPanel r={r} reply={reply?.region === r.id ? reply : null} ask={ask} />
        </div>
      </div>
    </section>
  )
}

function Galaxy({ sel, onPick }: { sel: string; onPick: (id: string) => void }) {
  const depot = at(region(DEPOT))
  const moving = LIFTS.filter(inTransit)
  return (
    <svg className="galaxy" viewBox="-340 -300 680 600" role="group" aria-label="Galaxy map of garrisons">
      {[...RINGS].reverse().map((ring) => <circle key={ring} className="ring" data-core={ring === 'Core' || undefined} r={RADIUS[ring]} />)}
      {RINGS.map((ring) => <text key={ring} className="ring-name" x={0} y={-RADIUS[ring] + 14}>{ring}</text>)}
      {REGIONS.filter((x) => x.id !== DEPOT).map((x) => <path key={x.id} className="lane" d={lane(depot, at(x))} />)}
      {sel !== DEPOT && <path key={sel} className="lane-on" pathLength={1} d={lane(depot, at(region(sel)))} />}
      {moving.map((l) => {
        const a = at(region(l.from)), b = at(region(l.to)), p = along(a, b, progress(l))
        return (
          <g key={l.id} className="ship" data-urgent={l.urgent || undefined} transform={`translate(${p.x} ${p.y})`} onClick={() => onPick(l.to === DEPOT ? l.from : l.to)}>
            <title>{`${l.ship}: ${num(l.troopers)} troopers to ${region(l.to).name}, lands ${when(l.lands)}`}</title>
            <circle className="halo" r={10} />
            <rect x={-4} y={-4} width={8} height={8} rx={1.5} transform="rotate(45)" />
          </g>
        )
      })}
      {REGIONS.map((x) => {
        const p = at(x), s = size(x), right = p.x >= -10
        return (
          <g key={x.id} className="region" role="button" tabIndex={0} aria-pressed={x.id === sel} aria-label={`${x.name}: ${STATE[x.status]}, ${num(x.troopers)} troopers`}
            transform={`translate(${p.x} ${p.y})`} onClick={() => onPick(x.id)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(x.id) } }}>
            <circle className="hit" r={Math.max(s, 18)} />
            <circle className="disc" r={s} />
            <circle className="pin" r={4} data-status={x.status} />
            <text className="name" x={right ? s + 7 : -s - 7} y={-2} textAnchor={right ? 'start' : 'end'}>{x.name}</text>
            <text className="count" x={right ? s + 7 : -s - 7} y={12} textAnchor={right ? 'start' : 'end'}>{num(x.troopers)}</text>
          </g>
        )
      })}
    </svg>
  )
}

function RegionPanel({ r, reply, ask }: { r: Region; reply: Reply | null; ask: (q: string) => void }) {
  const [text, setText] = useState('')
  const coming = LIFTS.filter((l) => l.to === r.id && l.lands > 0).sort((a, b) => a.lands - b.lands)
  const leaving = LIFTS.filter((l) => l.from === r.id && l.leaves > -1).sort((a, b) => a.leaves - b.leaves)
  const short = r.needed - r.troopers
  return (
    <aside className="panel bs-card" data-lead aria-live="polite">
      <div className="panel-in" key={r.id}>
        <div className="panel-top"><span className="bs-pill" data-status={r.status}>{STATE[r.status]}</span><span className="bs-id">{r.code}</span></div>
        <h3 className="bs-chapter">{r.name}</h3>
        <p className="bs-meta">{r.garrison} · {r.ring}, {r.sector}</p>

        <div className="strength">
          <p><span className="bs-stat" data-status={short > 0 ? r.status : undefined}>{num(r.troopers)}</span><span className="bs-meta"> of {num(r.needed)} needed</span></p>
          <div className="bs-meter" role="meter" aria-valuenow={r.troopers} aria-valuemax={r.needed} aria-label="Strength"><span style={{ '--value': Math.min(1, r.troopers / r.needed) } as React.CSSProperties} /></div>
        </div>
        <p className="bs-body">{r.note}</p>

        <dl className="facts">
          <div><dt>In command</dt><dd>{r.commander}</dd></div>
          <div><dt>How they get there</dt><dd>{r.id === DEPOT ? 'Every lift starts here' : <>Carida, then the {r.lane}. {r.days} {r.days === 1 ? 'day' : 'days'}.</>}</dd></div>
        </dl>

        <p className="sub">Stationed</p>
        <ul className="rows">{r.units.map((u) => <li key={u.name}><span>{u.name}</span><span className="bs-num">{num(u.count)}</span></li>)}</ul>

        <p className="sub">{r.id === DEPOT ? 'Leaving next' : 'Landing next'}</p>
        {(r.id === DEPOT ? LIFTS.filter((l) => l.from === DEPOT && l.leaves > 0).slice(0, 3) : coming).length ? (
          <ul className="rows">
            {(r.id === DEPOT ? LIFTS.filter((l) => l.from === DEPOT && l.leaves > 0).slice(0, 3) : coming).map((l) => (
              <li key={l.id}><span><b>{day(r.id === DEPOT ? l.leaves : l.lands)}</b> {l.ship}{l.urgent && <span className="bs-chip" data-status="danger">Urgent</span>}{r.id === DEPOT && <span className="bs-meta"> to {region(l.to).name}</span>}</span><span className="bs-num">{num(l.troopers)}</span></li>
            ))}
          </ul>
        ) : <p className="none bs-meta">Nothing in the next two weeks.</p>}
        {r.id !== DEPOT && leaving.length > 0 && <p className="bs-meta leaving">{leaving.map((l) => `${num(l.troopers)} leave ${when(l.leaves)} on the ${l.ship}, tour over.`).join(' ')}</p>}
      </div>

      <form className="ask" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { ask(text.trim()); setText('') } }}>
        <label className="sub" htmlFor="region-q"><MessageSquare size={13} />Ask about {r.name}</label>
        <div className="ask-row">
          <input id="region-q" className="bs-input" value={text} onChange={(e) => setText(e.target.value)} placeholder="When do the next troops arrive?" autoComplete="off" />
          <button className="bs-btn" disabled={!text.trim()}>Ask<span className="bs-kbd">↵</span></button>
        </div>
        <div className="chips">{SUGGESTED.map((q) => <button type="button" key={q} className="bs-chip" onClick={() => ask(q)}>{q}</button>)}</div>
        {reply && <div className="got" key={reply.q + reply.region}><p className="q">{reply.q}</p><p className="bs-body">{reply.text}</p></div>}
        <p className="bs-meta tip-line">Name another region in your question to switch to it.</p>
      </form>
    </aside>
  )
}

// ---- When they move ----

function Tip({ l, instant, lane }: { l: Lift; instant: boolean; lane: string }) {
  const [skip] = useState(instant)
  return (
    <div className="tip" data-instant={skip || undefined} style={{ left: `clamp(0px, ${pct((Math.max(D0, l.leaves) + Math.min(D1, l.lands)) / 2)} - 130px, calc(100% - 260px))` }}>
      <b>{l.ship}</b>
      <p>{region(l.from).name} to {region(l.to).name}, by the {lane}</p>
      <dl>
        <dt>Leaves</dt><dd>{day(l.leaves)}</dd>
        <dt>Lands</dt><dd>{day(l.lands)}</dd>
        <dt>Troopers</dt><dd>{num(l.troopers)}</dd>
        <dt>Carrying</dt><dd>{l.what}</dd>
      </dl>
    </div>
  )
}

const D0 = -3, D1 = 15
const pct = (n: number) => `${((n - D0) / (D1 - D0)) * 100}%`

function Schedule({ onPick }: { onPick: (id: string) => void }) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const [hover, setHover] = useState<Lift | null>(null)
  const rows = [...LIFTS].sort((a, b) => a.leaves - b.leaves)
  const box = useRef<HTMLDivElement>(null)
  // Once one lift's card is showing, moving to the next shows it at once, with no pop.
  const warm = useRef(false)
  useEffect(() => { warm.current = !!hover }, [hover])
  useEffect(() => setHover(null), [view])
  const place = (l: Lift) => (l.to === DEPOT ? l.from : l.to)
  return (
    <section id="schedule">
      <div className="wrap">
        <div className="head">
          <p className="label">When they move</p>
          <h2 className="bs-title">Every lift in the next two weeks.</h2>
          <p className="bs-lead">One line per lift, from the day it leaves to the day it lands. Pick a lift to see the region it is going to.</p>
        </div>
        <div className="bar">
          <ul className="legend bs-meta">
            <li><i data-k="transit" />In transit</li>
            <li><i data-k="planned" />Planned</li>
            <li><i data-k="urgent" />Urgent</li>
          </ul>
          <div className="bs-segmented" role="tablist" aria-label="View">
            <button className="bs-tab" role="tab" aria-selected={view === 'chart'} onClick={() => setView('chart')}>Chart</button>
            <button className="bs-tab" role="tab" aria-selected={view === 'table'} onClick={() => setView('table')}>Table</button>
          </div>
        </div>
        {view === 'chart' ? (
          <div className="gantt bs-card" ref={box} style={{ '--today': pct(0) } as React.CSSProperties} onPointerLeave={() => setHover(null)}>
            <div className="g-head">
              <span />
              <div className="g-axis">
                {Array.from({ length: D1 - D0 + 1 }, (_, i) => D0 + i).map((n) => <span key={n} className="tick" data-major={n % 3 === 0 || undefined} style={{ left: pct(n) }}>{n % 3 === 0 && n !== 0 ? day(n) : ''}</span>)}
                <span className="today-label" style={{ left: pct(0) }}>Today</span>
              </div>
            </div>
            {rows.map((l, i) => (
              <div className="g-row" key={l.id} data-below={i < 3 || undefined}>
                <span className="g-name"><b>{region(place(l)).name}</b><span className="bs-meta">{l.ship}</span></span>
                <div className="g-track">
                  <button className="g-bar" data-k={l.urgent ? 'urgent' : inTransit(l) ? 'transit' : l.lands <= 0 ? 'done' : 'planned'}
                    style={{ left: pct(Math.max(D0, l.leaves)), width: `calc(${pct(Math.min(D1, l.lands))} - ${pct(Math.max(D0, l.leaves))})` }}
                    onPointerEnter={() => setHover(l)} onFocus={() => setHover(l)} onBlur={() => setHover(null)} onClick={() => onPick(place(l))}
                    aria-label={`${l.ship}, ${region(l.from).name} to ${region(l.to).name}, leaves ${day(l.leaves)}, lands ${day(l.lands)}, ${l.troopers} troopers`}>
                    <span>{num(l.troopers)} {l.to === DEPOT ? 'going home' : 'troopers'}</span>
                  </button>
                  {hover === l && <Tip l={l} instant={warm.current} lane={region(place(l)).lane} />}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bs-table-wrap">
            <table className="bs-table">
              <thead><tr><th>Lift</th><th>From</th><th>To</th><th>Leaves</th><th>Lands</th><th className="r">Troopers</th></tr></thead>
              <tbody>{rows.map((l) => (
                <tr key={l.id} onClick={() => onPick(place(l))}>
                  <td>{l.ship}{l.urgent && <> <span className="bs-chip" data-status="danger">Urgent</span></>}</td><td>{region(l.from).name}</td><td>{region(l.to).name}</td><td>{day(l.leaves)}</td><td>{day(l.lands)}</td><td className="r bs-num">{num(l.troopers)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
