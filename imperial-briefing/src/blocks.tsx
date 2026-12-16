import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { byId, pageOf, type Block } from './brain'
import { Diagram, ICON, MiniFlow } from './chart'
import { DEPOT, LIFTS, REGIONS, STATE, day, inTransit, region } from './deployments'
import { Link } from './router'
import { SERVICES } from './services'
import { ConnectMap, Legend, askDown, askLink, askService } from './Connect'
import { LINKS, SHARED, fallout } from './links'

const num = (n: number) => n.toLocaleString('en-GB')

/** The pictures inside an answer. Each one can be used: dragged, opened or asked about. */
export function BlockView({ b, onAsk }: { b: Block; onAsk: (q: string) => void }) {
  switch (b.kind) {
    case 'flow': return <FlowBlock service={b.service} scenario={b.scenario} />
    case 'steps': return <StepsBlock service={b.service} scenario={b.scenario} />
    case 'parts': return <PartsBlock service={b.service} ids={b.ids} onAsk={onAsk} />
    case 'outage': return <OutageBlock service={b.service} part={b.part} onAsk={onAsk} />
    case 'region': return <RegionBlock id={b.region} />
    case 'regions': return <RegionsBlock ids={b.ids} onAsk={onAsk} />
    case 'lifts': return <LiftsBlock ids={b.ids} onAsk={onAsk} />
    case 'services': return <ServicesBlock />
    case 'links': return <LinksBlock focus={b.focus} link={b.link} down={b.down} onAsk={onAsk} />
  }
}

function Head({ title, meta, to, open = 'Open' }: { title: string; meta?: string; to?: string; open?: string }) {
  return (
    <div className="blk-head">
      <span><b>{title}</b>{meta && <span className="bs-meta">{meta}</span>}</span>
      {to && <Link className="bs-link" to={to}>{open}<ArrowUpRight size={13} /></Link>}
    </div>
  )
}

function FlowBlock({ service, scenario }: { service: string; scenario: string }) {
  const s = byId(service)
  const story = s.scenarios.find((x) => x.id === scenario) ?? s.scenarios[0]
  const [step, setStep] = useState(-1)
  const now = story.steps[step]
  return (
    <div className="blk blk-flow bs-card">
      <Head title={s.name} meta={story.name} to={pageOf(s.id)} open="Open service" />
      <Diagram service={s} story={story} auto tech={false} onStep={setStep} foot={44}>
        <div className="chrome caption" aria-live="polite">
          <span className="bs-id">{step >= 0 ? String(step + 1).padStart(2, '0') : '00'}</span>
          <span className="t" key={step}>{now ? now.title : s.start}</span>
          {now?.when && <span className="when bs-meta">{now.when}</span>}
          <span className="pips">{story.steps.map((_, i) => <i key={i} data-on={i <= step || undefined} />)}</span>
        </div>
      </Diagram>
    </div>
  )
}

function StepsBlock({ service, scenario }: { service: string; scenario: string }) {
  const s = byId(service)
  const story = s.scenarios.find((x) => x.id === scenario)!
  const [all, setAll] = useState(story.steps.length <= 5)
  const shown = all ? story.steps : story.steps.slice(0, 4)
  return (
    <div className="blk blk-steps">
      <ol>
        {shown.map((st, i) => (
          <li key={i}>
            <span className="bs-id">{String(i + 1).padStart(2, '0')}</span>
            <div><b>{st.title}</b>{st.tone && <span className="bs-chip" data-status={st.tone === 'alarm' ? 'danger' : 'active'}>{st.tone === 'alarm' ? 'Alarm' : 'All clear'}</span>}<p>{st.text}</p></div>
          </li>
        ))}
      </ol>
      {!all && <button className="bs-btn" data-variant="ghost" data-size="sm" onClick={() => setAll(true)}>Show all {story.steps.length} steps</button>}
    </div>
  )
}

function PartsBlock({ service, ids, onAsk }: { service: string; ids: string[]; onAsk: (q: string) => void }) {
  const s = byId(service)
  const parts = ids.map((id) => s.parts.find((p) => p.id === id)!).filter(Boolean)
  return (
    <ul className="blk blk-parts" data-many={parts.length > 3 || undefined}>
      {parts.map((p) => {
        const Icon = ICON[p.kind]
        return (
          <li key={p.id} className="bs-card">
            <div className="p-top"><span className="ic bs-raised"><Icon size={14} /></span><span><b>{p.name}</b><span className="bs-id">{p.tech}</span></span></div>
            <p className="bs-body">{p.does}</p>
            <button className="bs-link" onClick={() => onAsk(`What if the ${p.name.toLowerCase()} stops?`)}>If it stops<ArrowRight size={12} /></button>
          </li>
        )
      })}
    </ul>
  )
}

function RegionBlock({ id }: { id: string }) {
  const r = region(id)
  const next = LIFTS.filter((l) => l.to === id && l.lands > 0).sort((a, b) => a.lands - b.lands)[0]
  const short = r.needed - r.troopers
  return (
    <div className="blk blk-region bs-card">
      <div className="r-top">
        <div>
          <span className="bs-pill" data-status={r.status}>{STATE[r.status]}</span>
          <h4 className="bs-chapter">{r.name}</h4>
          <p className="bs-meta">{r.garrison} · {r.ring}</p>
        </div>
        <Link className="bs-link" to={`/troops?region=${r.id}`}>Show on map<ArrowUpRight size={13} /></Link>
      </div>
      <div className="r-stat">
        <p><span className="bs-stat-sm" data-status={short > 0 ? r.status : undefined}>{num(r.troopers)}</span><span className="bs-meta"> of {num(r.needed)} needed</span></p>
        <div className="bs-meter"><span style={{ '--value': Math.min(1, r.troopers / r.needed) } as React.CSSProperties} /></div>
      </div>
      <dl className="r-facts">
        <div><dt>In command</dt><dd>{r.commander}</dd></div>
        <div><dt>Route</dt><dd>{r.id === DEPOT ? 'The depot' : `${r.lane}, ${r.days} ${r.days === 1 ? 'day' : 'days'}`}</dd></div>
        <div><dt>Next landing</dt><dd>{next ? `${day(next.lands)}, ${num(next.troopers)}` : 'None planned'}</dd></div>
      </dl>
    </div>
  )
}

function RegionsBlock({ ids, onAsk }: { ids: string[]; onAsk: (q: string) => void }) {
  const rows = ids.map(region)
  const max = Math.max(...rows.map((r) => Math.max(r.troopers, r.needed)))
  return (
    <div className="blk blk-regions bs-card">
      <Head title="Regions" meta={`${rows.length} shown`} to="/troops#regions" open="Open map" />
      <ul>
        {rows.map((r) => (
          <li key={r.id}>
            <button onClick={() => onAsk(`What is happening on ${r.name}?`)}>
              <span className="nm"><span className="bs-dot" data-status={r.status} />{r.name}</span>
              <span className="bar" aria-hidden>
                <i style={{ width: `${(r.troopers / max) * 100}%` }} />
                <em style={{ left: `${(r.needed / max) * 100}%` }} />
              </span>
              <span className="bs-num">{num(r.troopers)}<span className="bs-meta"> / {num(r.needed)}</span></span>
            </button>
          </li>
        ))}
      </ul>
      <p className="bs-meta blk-note">The bar is troopers there now. The tick is how many the region needs. Pick a region to ask about it.</p>
    </div>
  )
}

function LiftsBlock({ ids, onAsk }: { ids: string[]; onAsk: (q: string) => void }) {
  const rows = ids.map((id) => LIFTS.find((l) => l.id === id)!)
  const d0 = Math.min(0, ...rows.map((l) => l.leaves)), d1 = Math.max(...rows.map((l) => l.lands))
  const pct = (n: number) => `${((n - d0) / (d1 - d0)) * 100}%`
  const place = (to: string, from: string) => region(to === DEPOT ? from : to).name
  return (
    <div className="blk blk-lifts bs-card" style={{ '--today': pct(0) } as React.CSSProperties}>
      <Head title="Lifts" meta={`${day(d0)} to ${day(d1)}`} to="/troops#schedule" open="Full schedule" />
      <ul>
        {rows.map((l) => (
          <li key={l.id}>
            <button onClick={() => onAsk(`When do the next troops arrive on ${place(l.to, l.from)}?`)}>
              <span className="nm"><b>{place(l.to, l.from)}</b><span className="bs-meta">{l.ship}</span></span>
              <span className="track"><i data-k={l.urgent ? 'urgent' : inTransit(l) ? 'transit' : 'planned'} style={{ left: pct(l.leaves), width: `calc(${pct(l.lands)} - ${pct(l.leaves)})` }} /></span>
              <span className="bs-num">{num(l.troopers)}<span className="bs-meta"> · {day(l.lands)}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ServicesBlock() {
  const troopers = REGIONS.reduce((a, r) => a + r.troopers, 0)
  return (
    <ul className="blk blk-services">
      {SERVICES.map((s) => (
        <li key={s.id}>
          <Link className="bs-card" to={pageOf(s.id)}>
            <div className="thumb"><MiniFlow service={s} /></div>
            <span className="sv-body"><b>{s.name}</b><span className="bs-meta">{s.stage} · {s.parts.length} parts</span></span>
          </Link>
        </li>
      ))}
      <li>
        <Link className="bs-card" to="/troops">
          <div className="thumb troops-thumb"><span className="bs-stat-sm">{num(troopers)}</span><span className="bs-meta">troopers in {REGIONS.length} regions</span></div>
          <span className="sv-body"><b>Troop deployments</b><span className="bs-meta">Live · map and schedule</span></span>
        </Link>
      </li>
    </ul>
  )
}

// A failure map: the service's parts on a small grid, the stopped one marked, the ones
// that wait for it dimmed, and everything else still working. Click a part to ask about it.
const GX = 168, GY = 92, NW = 140, NH = 44

function road(a: { x: number; y: number }, b: { x: number; y: number }) {
  if (a.y === b.y && b.x > a.x) return `M${a.x + NW / 2} ${a.y}H${b.x - NW / 2}`
  if (a.x === b.x) return b.y > a.y ? `M${a.x} ${a.y + NH / 2}V${b.y - NH / 2}` : `M${a.x} ${a.y - NH / 2}V${b.y + NH / 2}`
  if (b.x > a.x) { const m = (a.x + NW / 2 + b.x - NW / 2) / 2; return `M${a.x + NW / 2} ${a.y}C${m} ${a.y} ${m} ${b.y} ${b.x - NW / 2} ${b.y}` }
  const top = Math.min(a.y, b.y) - NH / 2 - 34
  return `M${a.x} ${a.y - NH / 2}C${a.x} ${top} ${b.x} ${top} ${b.x} ${b.y - NH / 2}`
}

function OutageBlock({ service, part, onAsk }: { service: string; part: string; onAsk: (q: string) => void }) {
  const s = byId(service)
  const down = s.parts.find((p) => p.id === part)!
  const waits = new Set(down.stops)
  const state = (id: string) => (id === part ? 'down' : waits.has(id) ? 'wait' : 'ok')
  const at = new Map(s.parts.map((p) => [p.id, { x: p.col * GX, y: p.row * GY }]))
  const xs = s.parts.map((p) => p.col * GX), ys = s.parts.map((p) => p.row * GY)
  const x0 = Math.min(...xs) - NW / 2 - 12, x1 = Math.max(...xs) + NW / 2 + 12
  const y0 = Math.min(...ys) - NH / 2 - 44, y1 = Math.max(...ys) + NH / 2 + 12
  const ok = s.parts.filter((p) => state(p.id) === 'ok')
  return (
    <div className="blk blk-outage bs-card">
      <Head title={s.name} meta={`If the ${down.name.toLowerCase()} stops`} to={`${pageOf(s.id)}#parts`} open="All parts" />
      <div className="o-map">
        <svg viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} style={{ '--vw': x1 - x0 } as React.CSSProperties} role="group" aria-label={`${s.name} with the ${down.name.toLowerCase()} stopped`}>
          {s.roads.map(([a, b]) => (
            <path key={a + b} className="o-road" data-cut={a === part || b === part || undefined} data-wait={(!(a === part || b === part) && (waits.has(a) || waits.has(b))) || undefined} d={road(at.get(a)!, at.get(b)!)} />
          ))}
          {s.parts.map((p) => {
            const st = state(p.id), Icon = ICON[p.kind], { x, y } = at.get(p.id)!
            const ask = () => onAsk(`What if the ${p.name.toLowerCase()} stops?`)
            return (
              <g key={p.id} className="o-node" data-state={st} transform={`translate(${x} ${y})`}
                role={st === 'down' ? undefined : 'button'} tabIndex={st === 'down' ? undefined : 0}
                aria-label={st === 'down' ? `${p.name}, stopped` : `${p.name}, ${st === 'wait' ? 'waiting' : 'still working'}. Ask what happens if it stops`}
                onClick={st === 'down' ? undefined : ask} onKeyDown={(e) => { if (st !== 'down' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ask() } }}>
                {st === 'down' && <rect className="o-pulse" x={-NW / 2} y={-NH / 2} width={NW} height={NH} rx={12} />}
                <rect className="o-card" x={-NW / 2} y={-NH / 2} width={NW} height={NH} rx={12} />
                <Icon x={-NW / 2 + 13} y={-8} width={16} height={16} strokeWidth={2} className="o-ic" />
                <text x={-NW / 2 + 38} y={5.5}>{p.name}</text>
                {st === 'down' && <g className="o-x" transform={`translate(${NW / 2 - 2} ${-NH / 2 + 2})`}><circle r={9} /><path d="M-3.2-3.2 3.2 3.2M3.2-3.2-3.2 3.2" /></g>}
              </g>
            )
          })}
        </svg>
      </div>
      <dl className="o-sum">
        <div data-state="down"><dt><i />Stopped</dt><dd>{down.name}</dd></div>
        <div data-state="wait"><dt><i />Waits until it is back</dt><dd>{waits.size ? s.parts.filter((p) => waits.has(p.id)).map((p) => p.name).join(', ') : 'Nothing'}</dd></div>
        <div data-state="ok"><dt><i />Keeps working</dt><dd>{ok.length ? ok.map((p) => p.name).join(', ') : 'Nothing'}</dd></div>
      </dl>
    </div>
  )
}

// How the services connect, inside an answer. Clicking a card or a line asks about it.
function LinksBlock({ focus, link, down, onAsk }: { focus?: string; link?: string; down?: string; onAsk: (q: string) => void }) {
  const pick = link ? { kind: 'link' as const, id: link } : focus ? { kind: 'service' as const, id: focus } : null
  const title = down ? `If ${byId(down).name} stops` : link ? 'One link' : focus ? `What ${byId(focus).name} connects to` : 'Every link'
  return (
    <div className="blk blk-links bs-card">
      <Head title="How the services connect" meta={title} to="/connections" open="Open map" />
      <ConnectMap pick={pick} down={down} label={`Map of how the services connect. ${title}`} onPick={(p) => {
        if (!p) return
        if (p.kind === 'link') onAsk(askLink(LINKS.find((l) => l.id === p.id)!))
        else if (p.kind === 'service') onAsk(down && p.id === down ? askService(p.id) : down ? askDown(p.id) : askService(p.id))
        else if (p.kind === 'shared') onAsk(`What is the ${SHARED.find((s) => s.id === p.id)!.name.toLowerCase()}?`)
      }} />
      <Legend />
      {down && (
        <ul className="c-fall">
          {fallout(down).map((f) => <li key={f.link.id}><span className="bs-dot" data-status="warning" /><div><b>{byId(f.other).name}</b><span className="bs-meta"> {f.verb} “{f.link.sends}”</span><p>{f.text}</p></div></li>)}
        </ul>
      )}
    </div>
  )
}
