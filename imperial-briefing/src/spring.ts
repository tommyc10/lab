export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** A spring with no bounce. `seconds` is roughly how long it takes to arrive. It keeps its speed when retargeted. */
export class Spring {
  target: number
  velocity = 0
  constructor(public value: number, private seconds: number) {
    this.target = value
  }
  to(v: number) {
    this.target = v
  }
  set(v: number) {
    this.value = this.target = v
    this.velocity = 0
  }
  get still() {
    return this.value === this.target && this.velocity === 0
  }
  step(dt: number) {
    if (this.still || dt <= 0) return
    // Exact solution, so a slow frame cannot make it overshoot.
    const w = (2 * Math.PI) / this.seconds
    const x = this.value - this.target
    const b = this.velocity + w * x
    const e = Math.exp(-w * dt)
    this.value = this.target + (x + b * dt) * e
    this.velocity = (this.velocity - w * b * dt) * e
    if (Math.abs(this.value - this.target) < 1e-4 && Math.abs(this.velocity) < 1e-3) this.set(this.target)
  }
}
