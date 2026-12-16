import { Castle, ClipboardList, Cpu, Crosshair, Database, Footprints, GraduationCap, HeartPulse, ListOrdered, MapPin, Minus, NotebookPen, PlaneTakeoff, Plus, Radar, RadioTower, Rocket, RotateCcw, Route, Satellite, ScanLine, ShieldCheck, Users, type LucideIcon } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { COL, ROW, Flow, d, shape } from './flow'
import type { Kind, Scenario, Service } from './services'

export const ICON: Record<Kind, LucideIcon> = {
  checkpoint: ScanLine, mast: RadioTower, gate: ShieldCheck, belt: ListOrdered, engine: Cpu, archive: Database,
  dish: Satellite, squad: Users, ledger: NotebookPen, table: Crosshair, pad: PlaneTakeoff, walker: Footprints,
  academy: GraduationCap, command: Castle, muster: ClipboardList, ship: Rocket, garrison: MapPin, report: Radar, patrol: Route, medbay: HeartPulse,
}
export const secs = (ms: number) => (ms < 995 ? `${(ms / 1000).toFixed(2)}` : `${(ms / 1000).toFixed(1)}`)
export const total = (s: Scenario, upTo = s.steps.length - 1) => s.steps.slice(0, upTo + 1).reduce((a, x) => a + x.ms, 0)

export function Mark() {
  return <svg className="mark" viewBox="0 0 24 24" aria-hidden><path d="M12 2.5 20.2 7.25v9.5L12 21.5 3.8 16.75v-9.5z" /><circle cx="12" cy="12" r="3.2" /></svg>
}

// ---- The chart ----

type Pick = { id: string; x: number; y: number }

export function Diagram({ service, story, auto, step, onStep, tech, follow = false, foot = 0, children }: { service: Service; story: Scenario; auto: boolean; step?: number; onStep?: (i: number) => void; tech: boolean; follow?: boolean; foot?: number; children?: React.ReactNode }) {
  const host = useRef<HTMLDivElement>(null)
  const flow = useRef<Flow | null>(null)
  const [pick, setPick] = useState<Pick | null>(null)
  const stepped = useRef(onStep)
  stepped.current = onStep

  useLayoutEffect(() => {
    const f = new Flow(host.current!, { follow, onStep: (i) => stepped.current?.(i), onPick: (id, at) => setPick(id && at ? { id, ...at } : null) })
    flow.current = f
    const all = import.meta.env.DEV ? ((window as unknown as { flows: Flow[] }).flows ??= []) : []
    all.push(f)
    return () => { f.destroy(); all.splice(all.indexOf(f), 1) }
  }, [])
  useLayoutEffect(() => { flow.current!.load(service); setPick(null) }, [service])
  useLayoutEffect(() => { flow.current!.setStory(story, auto) }, [story, auto])
  useEffect(() => { if (step !== undefined) flow.current!.go(step) }, [step, story])

  const part = pick && service.parts.find((p) => p.id === pick.id)
  return (
    <div ref={host} className="flow" data-foot={foot}>
      <div className="world">
        {service.parts.map((p) => {
          const Icon = ICON[p.kind]
          return (
            <button key={p.id} className="node" data-id={p.id} aria-label={`${p.name}: ${p.does}`}>
              <span className="ic"><Icon size={15} strokeWidth={2} /></span>
              <span className="tx"><b>{tech ? p.tech : p.name}</b><small>{tech ? p.name : p.tech}</small></span>
              <em className="busy bs-pill" data-status="danger">Busy</em>
            </button>
          )
        })}
        <div className="dot" aria-hidden />
        <div className="carry" aria-hidden />
        <div className="cut" aria-hidden />
      </div>
      <div className="chrome hint">Drag to look around. Drag a part to move it.</div>
      <div className="chrome tools">
        <button className="bs-btn reset" data-variant="ghost" data-size="sm" onClick={() => flow.current!.reset()}><RotateCcw />Reset</button>
        <button className="bs-icon-btn" aria-label="Zoom out" onClick={() => flow.current!.zoomBy(1 / 1.3)}><Minus /></button>
        <button className="bs-icon-btn" aria-label="Zoom in" onClick={() => flow.current!.zoomBy(1.3)}><Plus /></button>
      </div>
      {part && (
        <div className="chrome pop" style={{ translate: `${pick.x}px calc(${pick.y}px - 100%)` }} role="dialog" aria-label={part.name}>
          <b>{tech ? part.tech : part.name}</b>
          <p>{part.does}</p>
          <p className="if"><span>If it stops</span>{part.down}</p>
        </div>
      )}
      {children}
    </div>
  )
}


/** The same chart, drawn small and still: a thumbnail for the home page. */
export function MiniFlow({ service }: { service: Service }) {
  const at = new Map(service.parts.map((p) => [p.id, { x: p.col * COL, y: p.row * ROW }]))
  const xs = [...at.values()].map((p) => p.x), ys = [...at.values()].map((p) => p.y)
  const x0 = Math.min(...xs) - 130, y0 = Math.min(...ys) - 70, w = Math.max(...xs) - x0 + 130, h = Math.max(...ys) - y0 + 70
  return (
    <svg className="mini" viewBox={`${x0} ${y0} ${w} ${h}`} aria-hidden>
      {service.roads.map(([a, b]) => <path key={a + b} d={d(shape(at.get(a)!, at.get(b)!))} />)}
      {service.parts.map((p) => <rect key={p.id} x={p.col * COL - 92} y={p.row * ROW - 31} width={184} height={62} rx={14} />)}
    </svg>
  )
}
