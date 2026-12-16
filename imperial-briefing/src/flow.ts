import type { Scenario, Service } from './services'
import { Spring, clamp } from './spring'

// A flow chart that plays a request through a service. React draws the cards; this moves everything.

export const COL = 236
export const ROW = 132
const HW = 92
const HH = 31
type P = { x: number; y: number }
type Wire = { from: string; to: string; base: SVGPathElement; lit: SVGPathElement; pts: P[]; acc: number[]; len: number; rev: boolean }
type Seg = { wire: number; rev: boolean }

export type FlowEvents = {
  /** keep the camera on the request at a readable size, until someone moves the chart themselves */
  follow?: boolean
  onStep?: (step: number) => void
  onPick?: (id: string | null, at?: P) => void
}

const NS = 'http://www.w3.org/2000/svg'
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const bez = (g: P[], t: number): P => {
  const u = 1 - t
  return { x: u * u * u * g[0].x + 3 * u * u * t * g[1].x + 3 * u * t * t * g[2].x + t * t * t * g[3].x, y: u * u * u * g[0].y + 3 * u * u * t * g[1].y + 3 * u * t * t * g[2].y + t * t * t * g[3].y }
}
export const d = (g: P[]) => `M${g[0].x},${g[0].y} C${g[1].x},${g[1].y} ${g[2].x},${g[2].y} ${g[3].x},${g[3].y}`

/** Which way a wire leaves one card and enters the next. */
export function shape(a: P, b: P): P[] {
  const dx = b.x - a.x, dy = b.y - a.y
  if (dx > HW * 1.4) {
    const s = { x: a.x + HW, y: a.y }, e = { x: b.x - HW, y: b.y }, k = Math.max(30, (e.x - s.x) * 0.5)
    return [s, { x: s.x + k, y: s.y }, { x: e.x - k, y: e.y }, e]
  }
  if (Math.abs(dx) <= HW * 1.4) {
    const v = Math.sign(dy) || 1, s = { x: a.x, y: a.y + HH * v }, e = { x: b.x, y: b.y - HH * v }, k = Math.max(20, Math.abs(e.y - s.y) * 0.5) * v
    return [s, { x: s.x, y: s.y + k }, { x: e.x, y: e.y - k }, e]
  }
  // Going back: from a card above, sweep down into the top; on one level, arch over everything between.
  if (a.y < b.y - HH) {
    const s = { x: a.x - HW, y: a.y }, e = { x: b.x, y: b.y - HH }
    return [s, { x: e.x + (s.x - e.x) * 0.35, y: s.y }, { x: e.x, y: s.y + (e.y - s.y) * 0.35 }, e]
  }
  const top = Math.min(a.y, b.y) - HH - (34 + Math.abs(dx) * 0.13)
  return [{ x: a.x, y: a.y - HH }, { x: a.x, y: top }, { x: b.x, y: top }, { x: b.x, y: b.y - HH }]
}

/** Writes only when the value changes, so a frame that changes nothing restyles nothing. */
const put = (el: HTMLElement | SVGElement, key: string, v: string) => { if (el.dataset[key] !== v) el.dataset[key] = v }
const flag = (el: Element, name: string, on: boolean) => { if (el.hasAttribute(name) !== on) el.toggleAttribute(name, on) }

export class Flow {
  private world: HTMLElement
  private grid: HTMLElement
  private gs = 0
  private svg: SVGSVGElement
  private dot: HTMLElement
  private carry: HTMLElement
  private mark: HTMLElement
  private service!: Service
  private pos = new Map<string, P>()
  private nodes = new Map<string, HTMLElement>()
  private wires: Wire[] = []

  private z = 1
  private tx = 0
  private ty = 0
  private cam: { x: Spring; y: Spring; z: Spring } | null = null
  private vx = 0
  private vy = 0
  private touched = false

  private story: Scenario | null = null
  private auto = false
  step = -1
  private leg = 1
  private rest = 0
  private wait = 0
  private segs: Seg[] = []
  private trail = new Map<number, boolean>()
  private shown = 0
  private cut = -1

  private running = false
  private visible = true
  private last = 0
  private raf = 0
  private stop = new AbortController()
  private calm = matchMedia('(prefers-reduced-motion: reduce)')
  private press: { id: string | null; x: number; y: number; lx: number; ly: number; moved: boolean; t: number; px: number; py: number } | null = null
  private pinch = new Map<number, P>()

  constructor(private host: HTMLElement, private on: FlowEvents = {}) {
    this.world = host.querySelector('.world')!
    this.dot = host.querySelector('.dot')!
    this.carry = host.querySelector('.carry')!
    this.mark = host.querySelector('.cut')!
    // The dot grid is its own layer, moved by transform. Driving it through CSS variables on the
    // host would restyle every card in the chart on every frame of a drag.
    this.grid = document.createElement('div')
    this.grid.className = 'grid-bg'
    this.grid.setAttribute('aria-hidden', '')
    host.prepend(this.grid)
    this.svg = document.createElementNS(NS, 'svg')
    this.svg.classList.add('wires')
    this.svg.innerHTML = '<defs><marker id="tip" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1,1.5 L7.5,5 L1,8.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>'
    this.world.prepend(this.svg)
    this.listen()
    const ro = new ResizeObserver(() => { if (!this.touched) this.fit(true) })
    ro.observe(host)
    const io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.wake() })
    io.observe(host)
    this.stop.signal.addEventListener('abort', () => { ro.disconnect(); io.disconnect() })
  }

  destroy() { this.stop.abort(); cancelAnimationFrame(this.raf) }

  // ---- What the page asks for ----

  /** Call after React has drawn the cards for this service. */
  load(service: Service) {
    this.service = service
    this.nodes = new Map([...this.world.querySelectorAll<HTMLElement>('.node')].map((el) => [el.dataset.id!, el]))
    this.reset(true)
  }

  /** Puts every card back where it started, and the camera too. */
  reset(instant = false) {
    this.pos = new Map(this.service.parts.map((p) => [p.id, { x: p.col * COL, y: p.row * ROW }]))
    this.svg.querySelectorAll('g').forEach((g) => g.remove())
    const base = document.createElementNS(NS, 'g'), lit = document.createElementNS(NS, 'g')
    lit.classList.add('lit')
    this.svg.append(base, lit)
    this.wires = this.service.roads.map(([from, to]) => {
      const a = document.createElementNS(NS, 'path'), b = document.createElementNS(NS, 'path')
      a.setAttribute('marker-end', 'url(#tip)')
      base.append(a); lit.append(b)
      return { from, to, base: a, lit: b, pts: [], acc: [], len: 0, rev: false }
    })
    for (const id of this.pos.keys()) this.place(id)
    this.touched = false
    this.host.toggleAttribute('data-moved', false)
    this.fit(instant)
    this.wake()
  }

  setStory(s: Scenario | null, auto: boolean) {
    this.story = s
    this.auto = auto
    this.trail.clear()
    this.segs = []
    this.step = -1
    this.wait = auto ? 0.7 : 0
    this.paintNodes()
    this.wake()
  }

  /** Shows a step. The next step travels there; any other cuts straight to it. */
  go(i: number, travel = i === this.step + 1) {
    const s = this.story
    if (!s) return
    i = clamp(i, -1, s.steps.length - 1)
    this.trail.clear()
    for (let j = 1; j < i; j++) for (const g of this.find(s.steps[j - 1].at, s.steps[j].at)) this.trail.set(g.wire, g.rev)
    this.segs = i > 0 ? this.find(s.steps[i - 1].at, s.steps[i].at) : []
    this.step = i
    this.leg = travel && this.segs.length && !this.calm.matches ? 0 : 1
    if (this.leg === 1) this.segs.forEach((g) => this.trail.set(g.wire, g.rev))
    this.rest = 0
    const here = s.steps[i]
    const ahead = here?.fx === 'cut' ? s.steps.slice(i).find((x) => x.at !== here.at) : undefined
    this.cut = ahead ? this.find(here.at, ahead.at)[0]?.wire ?? -1 : -1
    this.paintNodes()
    this.aim()
    this.on.onStep?.(i)
    this.wake()
  }

  private aim(): void {
    if (!this.on.follow || this.touched || !this.story) return
    const here = this.story.steps[this.step]
    if (!here) return this.fit()
    const r = this.host.getBoundingClientRect()
    const a = this.pos.get(this.story.steps[Math.max(0, this.step - 1)].at)!, b = this.pos.get(here.at)!
    const z = Math.max(this.fitZoom(), r.width < 640 ? 0.62 : 0.86)
    const x = (a.x + b.x * 2) / 3, y = (a.y + b.y * 2) / 3
    this.fly(r.width / 2 - x * z, r.height / 2 - y * z, z)
  }

  zoomBy(f: number) {
    const r = this.host.getBoundingClientRect()
    this.zoomAt(r.width / 2, r.height / 2, f, true)
  }

  // ---- Layout ----

  private place(id: string) {
    const p = this.pos.get(id)!, el = this.nodes.get(id)
    // `translate`, not `transform`: a held card is scaled up, and a scale written after a
    // transform would scale this offset too, so the card would run ahead of the pointer.
    if (el) el.style.translate = `${p.x - HW}px ${p.y - HH}px`
    this.wires.forEach((w) => { if (w.from === id || w.to === id) this.shapeWire(w) })
  }

  private shapeWire(w: Wire) {
    const g = shape(this.pos.get(w.from)!, this.pos.get(w.to)!)
    w.pts = Array.from({ length: 33 }, (_, i) => bez(g, i / 32))
    w.acc = [0]
    for (let i = 1; i < w.pts.length; i++) w.acc.push(w.acc[i - 1] + Math.hypot(w.pts[i].x - w.pts[i - 1].x, w.pts[i].y - w.pts[i - 1].y))
    w.len = w.acc[w.acc.length - 1]
    w.base.setAttribute('d', d(g))
    w.rev = !w.rev
    this.dress(w, !w.rev)
  }

  /** The lit copy is drawn in the direction the request last went. */
  private dress(w: Wire, rev: boolean) {
    if (w.rev === rev) return
    w.rev = rev
    const g = shape(this.pos.get(w.from)!, this.pos.get(w.to)!)
    w.lit.setAttribute('d', d(rev ? [...g].reverse() : g))
    w.lit.style.strokeDasharray = `${w.len} ${w.len}`
  }

  private at(w: Wire, f: number, rev: boolean): P {
    let s = clamp(rev ? 1 - f : f, 0, 1) * w.len, i = 1
    while (i < w.acc.length - 1 && w.acc[i] < s) i++
    const t = (s - w.acc[i - 1]) / (w.acc[i] - w.acc[i - 1] || 1)
    return { x: w.pts[i - 1].x + (w.pts[i].x - w.pts[i - 1].x) * t, y: w.pts[i - 1].y + (w.pts[i].y - w.pts[i - 1].y) * t }
  }

  private find(from: string, to: string): Seg[] {
    if (from === to) return []
    const seen = new Map<string, { wire: number; rev: boolean; prev: string } | null>([[from, null]])
    const queue = [from]
    while (queue.length) {
      const here = queue.shift()!
      this.wires.forEach((w, wire) => {
        const next = w.from === here ? w.to : w.to === here ? w.from : null
        if (next && !seen.has(next)) { seen.set(next, { wire, rev: w.to === here, prev: here }); queue.push(next) }
      })
    }
    const way: Seg[] = []
    for (let n = to; seen.get(n); n = seen.get(n)!.prev) way.unshift({ wire: seen.get(n)!.wire, rev: seen.get(n)!.rev })
    return way
  }

  private paintNodes() {
    const s = this.story, now = s?.steps[this.step]
    const met = new Set(s?.steps.slice(0, Math.max(0, this.step)).map((x) => x.at))
    const inStory = new Set(s?.steps.map((x) => x.at))
    for (const [id, el] of this.nodes) {
      const state = now?.at === id ? 'now' : met.has(id) ? 'met' : ''
      put(el, 'state', state)
      put(el, 'tone', state === 'now' ? now?.tone ?? 'signal' : '')
      flag(el, 'data-aside', !!s && this.step >= 0 && !inStory.has(id))
      const kind = this.service.parts.find((p) => p.id === id)!.kind
      flag(el, 'data-busy', now?.fx === 'crowd' && (kind === 'belt' || kind === 'engine'))
    }
  }

  // ---- Camera ----

  private bounds() {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
    for (const p of this.pos.values()) { x0 = Math.min(x0, p.x - HW); x1 = Math.max(x1, p.x + HW); y0 = Math.min(y0, p.y - HH); y1 = Math.max(y1, p.y + HH + 14) }
    for (const w of this.wires) for (const p of w.pts) { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y) }
    return { x0, y0: y0 - 34, x1, y1 }
  }
  private fitZoom() {
    const r = this.host.getBoundingClientRect(), b = this.bounds()
    const pad = r.width < 640 ? 20 : 56, foot = Number(this.host.dataset.foot ?? 0)
    return clamp(Math.min((r.width - pad * 2) / (b.x1 - b.x0), (r.height - pad * 2 - foot) / (b.y1 - b.y0)), 0.3, 1.08)
  }
  private fit(instant = false): void {
    const r = this.host.getBoundingClientRect()
    if (!r.width) return
    if (this.on.follow && this.story?.steps[this.step] && !this.touched) return this.aim()
    const foot = Number(this.host.dataset.foot ?? 0)
    const b = this.bounds()
    const z = this.fitZoom()
    const x = r.width / 2 - ((b.x0 + b.x1) / 2) * z, y = (r.height - foot) / 2 - ((b.y0 + b.y1) / 2) * z
    if (instant || this.calm.matches) { this.cam = null; this.z = z; this.tx = x; this.ty = y; this.apply() }
    else this.fly(x, y, z)
  }
  private fly(x: number, y: number, z: number) {
    this.vx = this.vy = 0
    this.cam ??= { x: new Spring(this.tx, 0.6), y: new Spring(this.ty, 0.6), z: new Spring(this.z, 0.6) }
    this.cam.x.to(x); this.cam.y.to(y); this.cam.z.to(z)
    this.wake()
  }
  private zoomAt(x: number, y: number, f: number, smooth = false) {
    const z = clamp((this.cam ? this.cam.z.target : this.z) * f, 0.3, 2.4)
    const wx = (x - this.tx) / this.z, wy = (y - this.ty) / this.z
    this.moved()
    if (smooth && !this.calm.matches) this.fly(x - wx * z, y - wy * z, z)
    else { this.cam = null; this.z = z; this.tx = x - wx * z; this.ty = y - wy * z; this.apply() }
  }
  private apply() {
    this.world.style.transform = `translate(${this.tx}px, ${this.ty}px) scale(${this.z})`
    // The grid repeats every `gs` pixels, so it only ever needs to move by less than one cell.
    const gs = 26 * this.z
    if (gs !== this.gs) { this.gs = gs; this.grid.style.backgroundSize = `${gs}px ${gs}px` }
    const m = (v: number) => (((v % gs) + gs) % gs) - gs
    this.grid.style.transform = `translate(${m(this.tx)}px, ${m(this.ty)}px)`
  }
  private moved() { if (!this.touched) { this.touched = true; this.host.toggleAttribute('data-moved', true) } }

  // ---- Pointer ----

  private local(e: { clientX: number; clientY: number }) { const r = this.host.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }

  private listen() {
    const o = { signal: this.stop.signal }, h = this.host
    h.addEventListener('pointerdown', (e) => {
      if (e.button || (e.target as Element).closest('.chrome')) return
      const p = this.local(e)
      this.pinch.set(e.pointerId, p)
      if (this.pinch.size > 1) { this.press = null; return }
      const node = (e.target as Element).closest<HTMLElement>('.node')
      const id = node?.dataset.id ?? null
      const at = id ? this.pos.get(id)! : { x: 0, y: 0 }
      this.press = { id, ...p, lx: p.x, ly: p.y, moved: false, t: e.timeStamp, px: at.x, py: at.y }
      this.cam = null; this.vx = this.vy = 0
    }, o)
    h.addEventListener('pointermove', (e) => {
      if (!this.pinch.has(e.pointerId)) return
      const p = this.local(e), was = this.pinch.get(e.pointerId)!
      this.pinch.set(e.pointerId, p)
      if (this.pinch.size === 2) {
        const [a, b] = [...this.pinch.values()], other = a === p ? b : a
        const d0 = Math.hypot(was.x - other.x, was.y - other.y), d1 = Math.hypot(p.x - other.x, p.y - other.y)
        if (d0 > 10) this.zoomAt((p.x + other.x) / 2, (p.y + other.y) / 2, d1 / d0)
        return
      }
      const q = this.press
      if (!q) return
      if (!q.moved) {
        if (Math.hypot(p.x - q.x, p.y - q.y) < 4) return
        q.moved = true
        h.setPointerCapture(e.pointerId)
        h.dataset.drag = q.id ? 'node' : 'pan'
        if (q.id) this.nodes.get(q.id)!.dataset.held = ''
        this.on.onPick?.(null)
      }
      if (q.id) {
        this.pos.set(q.id, { x: q.px + (p.x - q.x) / this.z, y: q.py + (p.y - q.y) / this.z })
        this.place(q.id)
      } else {
        const dt = Math.max(1, e.timeStamp - q.t) / 1000
        this.vx = (p.x - q.lx) / dt; this.vy = (p.y - q.ly) / dt
        this.tx += p.x - q.lx; this.ty += p.y - q.ly; this.apply()
      }
      q.lx = p.x; q.ly = p.y; q.t = e.timeStamp
      this.moved()
      this.wake()
    }, o)
    const up = (e: PointerEvent) => {
      if (!this.pinch.delete(e.pointerId)) return
      const q = this.press
      this.press = null
      delete h.dataset.drag
      if (!q) return
      if (q.id) delete this.nodes.get(q.id)!.dataset.held
      if (!q.moved) {
        if (e.type !== 'pointerup') return
        if (!q.id) return this.on.onPick?.(null)
        const p = this.pos.get(q.id)!
        return this.on.onPick?.(q.id, { x: p.x * this.z + this.tx, y: (p.y - HH) * this.z + this.ty })
      }
      if (q.id || e.timeStamp - q.t > 60 || this.calm.matches) this.vx = this.vy = 0
      this.wake()
    }
    h.addEventListener('pointerup', up, o)
    h.addEventListener('pointercancel', up, o)
    // A plain scroll belongs to the page; pinch or ⌘-scroll zooms the chart.
    h.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const p = this.local(e)
      this.zoomAt(p.x, p.y, Math.exp(-clamp(e.deltaY, -50, 50) * 0.012))
    }, { ...o, passive: false })
  }

  // ---- Frame ----

  private wake() {
    if (this.running || !this.visible) return
    this.running = true
    this.last = 0
    this.raf = requestAnimationFrame(this.frame)
  }

  private frame = (now: number) => {
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0)
    this.last = now
    const busy = this.tick(dt)
    this.draw()
    if (busy && this.visible) this.raf = requestAnimationFrame(this.frame)
    else this.running = false
  }

  private dwell() {
    const s = this.story?.steps[this.step]
    return s ? 1.6 + `${s.title} ${s.text}`.split(' ').length * 0.13 : 0
  }

  /** Moves time on. Says whether anything is still moving. */
  private tick(dt: number) {
    let busy = false
    if (this.cam) {
      const { x, y, z } = this.cam
      x.step(dt); y.step(dt); z.step(dt)
      this.tx = x.value; this.ty = y.value; this.z = z.value
      this.apply()
      if (x.still && y.still && z.still) this.cam = null
      busy = true
    } else if (!this.press && (this.vx || this.vy)) {
      this.tx += this.vx * dt; this.ty += this.vy * dt; this.apply()
      const f = Math.exp(-dt * 5)
      this.vx *= f; this.vy *= f
      if (Math.hypot(this.vx, this.vy) < 6) this.vx = this.vy = 0
      busy = true
    }
    const s = this.story
    if (s) {
      if (this.auto && this.step < 0) {
        this.wait -= dt
        if (this.wait <= 0) this.go(0, false)
        busy = true
      } else if (this.leg < 1) {
        const len = this.segs.reduce((a, g) => a + this.wires[g.wire].len, 0)
        this.leg = Math.min(1, this.leg + dt / clamp(len / 380, 0.55, 1.3))
        if (this.leg === 1) this.segs.forEach((g) => this.trail.set(g.wire, g.rev))
        busy = true
      } else if (this.auto) {
        this.rest += dt
        const last = this.step === s.steps.length - 1
        if (!last && this.rest > this.dwell()) this.go(this.step + 1)
        else if (last && this.rest > this.dwell() + 2.2) { this.setStory(s, true); this.wait = 0.3 }
        busy = true
      }
      if (this.cut >= 0) busy = true
    }
    const target = this.step >= 0 ? 1 : 0
    this.shown += (target - this.shown) * (1 - Math.exp(-dt * 10))
    if (Math.abs(target - this.shown) > 0.01) busy = true
    return busy
  }

  private draw() {
    const s = this.story, here = s?.steps[this.step]
    // Wires: what the request has been through stays lit; the leg it is on now draws itself in.
    const len = this.segs.reduce((a, g) => a + this.wires[g.wire].len, 0)
    let run = ease(this.leg) * len
    const now = new Map<number, number>()
    for (const g of this.segs) { const w = this.wires[g.wire]; now.set(g.wire, clamp(run / w.len, 0, 1)); run -= w.len }
    this.wires.forEach((w, i) => {
      const f = now.has(i) && this.leg < 1 ? now.get(i)! : this.trail.has(i) ? 1 : 0
      const rev = now.has(i) ? this.segs.find((g) => g.wire === i)!.rev : this.trail.get(i) ?? w.rev
      this.dress(w, rev)
      const off = String(w.len * (1 - f))
      if (w.lit.style.strokeDashoffset !== off) w.lit.style.strokeDashoffset = off
      put(w.lit, 'state', now.has(i) ? 'now' : 'met')
      flag(w.base, 'data-cut', i === this.cut)
    })
    put(this.host, 'tone', here?.tone ?? 'signal')

    // The request: riding the wires, trying a broken one, or waiting where it arrived.
    let p: P | null = null
    if (here) {
      if (this.leg < 1 && this.segs.length) {
        let r = ease(this.leg) * len
        for (const g of this.segs) { const w = this.wires[g.wire]; if (r <= w.len || g === this.segs[this.segs.length - 1]) { p = this.at(w, r / w.len, g.rev); break } r -= w.len }
      } else if (this.cut >= 0 && !this.calm.matches) {
        const w = this.wires[this.cut], g = this.find(here.at, w.from === here.at ? w.to : w.from)[0]
        p = this.at(w, Math.max(0, Math.sin(performance.now() / 480)) * 0.38, g.rev)
      } else if (this.segs.length) {
        const g = this.segs[this.segs.length - 1]
        p = this.at(this.wires[g.wire], 1, g.rev)
      } else {
        const c = this.pos.get(here.at)!
        p = { x: c.x + HW, y: c.y }
      }
    }
    if (this.cut >= 0) {
      const m = this.at(this.wires[this.cut], 0.5, false)
      // `translate`, so the mark's own scale-in does not scale where it sits.
      this.mark.style.translate = `${m.x}px ${m.y}px`
    }
    flag(this.mark, 'data-show', this.cut >= 0)
    if (p) {
      this.dot.style.transform = `translate(${p.x}px, ${p.y}px)`
      this.carry.style.transform = `translate(${p.x}px, ${p.y - 14}px)`
      const text = this.leg < 1 && this.step > 0 ? s!.steps[this.step - 1].carry : here!.carry
      if (this.carry.textContent !== text) this.carry.textContent = text
    }
    this.dot.style.opacity = this.carry.style.opacity = String(this.shown)
  }
}
