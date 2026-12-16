import { ArrowRight, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { MiniFlow, secs, total } from './chart'
import { Link, go } from './router'
import { PLANNED, SERVICES, type Area, type Service } from './services'
import { DEPOT, LIFTS, REGIONS, STATE, inTransit } from './deployments'

const AREAS = ['All', 'Garrison', 'Field', 'Logistics'] as const
const num = (n: number) => n.toLocaleString('en-GB')
const dotFor = (s: Service['stage']) => (s === 'Pilot' ? { 'data-status': 'inactive' } : { 'data-status': 'active', 'data-hollow': s === 'Rolling out' || undefined })

const TROOP_WORDS = ['troop', 'trooper', 'deploy', 'region', 'garrison', 'lift', 'ship', ...REGIONS.map((r) => r.name.toLowerCase())]

export function Hub() {
  const [q, setQ] = useState('')
  const [area, setArea] = useState<(typeof AREAS)[number]>('All')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== '/' || (e.target as Element).closest('input, textarea')) return
      e.preventDefault()
      input.current!.focus()
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [])

  const t = q.trim().toLowerCase()
  const fits = (s: Service) => (area === 'All' || s.area === area) &&
    (!t || [s.name, s.pitch, s.area, s.owner, ...s.parts.flatMap((p) => [p.name, p.tech])].some((x) => x.toLowerCase().includes(t)))
  const shown = SERVICES.filter(fits)
  const troops = (area === 'All' || area === 'Field') && (!t || 'troop deployments'.includes(t) || TROOP_WORDS.some((w) => w.includes(t) || t.includes(w)))
  const planned = PLANNED.filter((p) => (area === 'All' || p.area === area) && (!t || (p.name + p.pitch).toLowerCase().includes(t)))

  function open() {
    if (troops && !shown.length) go('/troops')
    else if (shown[0]) go(`/services/${shown[0].id}`)
  }

  return (
    <>
      <section className="hub-hero">
        <div className="wrap">
          <p className="label">Imperial Army · Digital Services</p>
          <h1 className="bs-hero">Choose a service.</h1>
          <p className="bs-lead">See how each service works, what happens when part of it fails, and ask it anything.</p>
          <div className="finder">
            <label className="bs-search">
              <Search />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') open(); if (e.key === 'Escape') { setQ(''); input.current!.blur() } }}
                placeholder="Search services, parts or regions" aria-label="Search services" />
              <span className="bs-kbd">/</span>
            </label>
            <div className="bs-segmented" role="tablist" aria-label="Area">
              {AREAS.map((a) => (
                <button key={a} className="bs-tab" role="tab" aria-selected={a === area} onClick={() => setArea(a)}>
                  {a}<span className="bs-count">{a === 'All' ? SERVICES.length + 1 : SERVICES.filter((s) => s.area === a).length + (a === 'Field' ? 1 : 0)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="catalogue" aria-label="Services">
        <div className="wrap">
          {troops && <TroopCard />}
          {shown.length > 0 && (
            <ul className="cards">
              {shown.map((s) => (
                <li key={s.id}>
                  <Link className="svc bs-card" to={`/services/${s.id}`}>
                    <div className="thumb"><MiniFlow service={s} /></div>
                    <div className="svc-body">
                      <div className="svc-top"><span className="bs-badge"><span className="bs-dot" {...dotFor(s.stage)} />{s.stage}</span><span className="bs-meta">{s.area}</span></div>
                      <h2 className="bs-card-title">{s.name}</h2>
                      <p className="bs-body">{s.pitch}</p>
                      <p className="svc-foot bs-meta"><span>{s.parts.length} parts · {secs(total(s.scenarios[0]))}s start to finish</span><ArrowRight size={14} /></p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {!troops && !shown.length && (
            <div className="bs-empty">No service matches “{q}”. Try a part, like “relay”, or a region, like “Lothal”.</div>
          )}
          {planned.length > 0 && (
            <div className="planned">
              <p className="sub">Coming next</p>
              <ul>
                {planned.map((p) => (
                  <li key={p.name}><span className="bs-dot" data-status="inactive" /><b>{p.name}</b><span className="bs-body">{p.pitch}</span><span className="bs-meta">{p.area} · {p.when}</span></li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

function TroopCard() {
  const all = REGIONS.reduce((a, r) => a + r.troopers, 0)
  const moving = LIFTS.filter(inTransit)
  const worst = REGIONS.filter((r) => r.status === 'danger' || r.status === 'warning')
  return (
    <Link className="feature bs-card" data-lead to="/troops">
      <div className="feature-body">
        <div className="svc-top start"><span className="bs-badge"><span className="bs-dot" data-status="active" />Live</span><span className="bs-meta">Field · Sector Command</span></div>
        <h2 className="bs-title">Troop deployments</h2>
        <p className="bs-body">Where every trooper is, where they go next and how they get there. Ask about any region.</p>
        <dl className="mini-stats">
          <div><dt className="bs-stat-label">Troopers</dt><dd className="bs-stat-sm">{num(all)}</dd></div>
          <div><dt className="bs-stat-label">Lifts in transit</dt><dd className="bs-stat-sm">{moving.length}</dd></div>
          <div><dt className="bs-stat-label">Running short</dt><dd className="bs-stat-sm" data-status="warning">{worst.length}</dd></div>
        </dl>
        <span className="bs-btn" data-variant="primary">Open troop deployments<ArrowRight /></span>
      </div>
      <MiniGalaxy />
    </Link>
  )
}

/** A still, small copy of the galaxy map on the Troops page. */
function MiniGalaxy() {
  const R = [70, 118, 166, 214, 262]
  const ring: Record<string, number> = { Core: 0, Colonies: 1, 'Inner Rim': 2, 'Mid Rim': 3, 'Outer Rim': 4 }
  const at = (r: (typeof REGIONS)[number]) => { const a = (r.angle * Math.PI) / 180, d = R[ring[r.ring]]; return [d * Math.cos(a), d * Math.sin(a)] }
  const [dx, dy] = at(REGIONS.find((r) => r.id === DEPOT)!)
  return (
    <svg className="mini-galaxy" viewBox="-290 -290 580 580" aria-hidden>
      {R.map((r) => <circle key={r} className="ring" r={r} />)}
      {REGIONS.filter((r) => r.id !== DEPOT).map((r) => { const [x, y] = at(r); return <path key={r.id} className="lane" d={`M${dx},${dy} Q${(dx + x) * 0.3},${(dy + y) * 0.3} ${x},${y}`} /> })}
      {REGIONS.map((r) => { const [x, y] = at(r); return <g key={r.id} transform={`translate(${x} ${y})`}><circle className="disc" r={3 + Math.sqrt(r.troopers) / 6} /><circle className="pin" r={6} data-status={r.status}><title>{`${r.name}: ${STATE[r.status]}`}</title></circle></g> })}
    </svg>
  )
}
