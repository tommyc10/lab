/* A drop of clear glass that carries the chosen chip from one option to the next: switching a filter or
 * a segmented control, or moving between pages in the sidebar. Rendered once, by the app.
 *
 * It exists only while something is moving. A press lifts the chip into glass. A click sends it: the
 * front edge leaves first and the back edge follows, so it stretches on the way, bending the words it
 * passes over at its rim. It rests a moment on the new choice, lights it, and sinks back into a chip. At
 * rest there is no glass, so no page or tab needs to know about it.
 *
 * lens.ts draws the glass and picture.ts the words inside it.
 *
 * A choice made from the keyboard is simply there, and so is every choice with reduced motion. */

import { useEffect, useRef } from 'react';
import { createLens, type Lens } from './lens';
import { lookOf, paint, type Look } from './picture';
import './GlassDrop.css';

/** The replay's own controls already slide their chip. */
const TABS = '.mn-tabs:not(.ol-thumbed)';

/** How quickly it travels, and how quickly it swells and sinks. Higher is quicker. */
const TRAVEL = 42;
const SWELL = 44;
/** How much longer it gets for its speed, in seconds of travel, and the most it ever gets, in pixels: a
 *  trip down the whole sidebar is still a chip moving, not a panel. */
const STRETCH = 0.018;
const LONGEST = 18;
/** How far full glass reaches past the chip on every side, and so past its row, in pixels. */
const GROW = 2;
/** Room round the options for the glass to reach into. */
const ROOM = 12;
const CHIP_RADIUS = 7;

const AXES = ['x', 'y', 'w', 'h'] as const;

/** A value on its way somewhere, easing in as well as out: it follows a guide, and the guide follows the
 *  goal. Neither overshoots, and a new goal halfway bends the path without a jolt. */
class Glide {
  private guide = 0;
  private guideSpeed = 0;
  at = 0;
  speed = 0;

  place(at: number) {
    this.at = this.guide = at;
    this.speed = this.guideSpeed = 0;
  }

  step(goal: number, seconds: number) {
    [this.guide, this.guideSpeed] = follow(this.guide, this.guideSpeed, goal, TRAVEL, seconds);
    [this.at, this.speed] = follow(this.at, this.speed, this.guide, TRAVEL, seconds);
  }
}

/** One step of a spring that never overshoots, exact however long the frame took. */
function follow(at: number, speed: number, goal: number, rate: number, seconds: number): [number, number] {
  const off = at - goal;
  const pull = (speed + rate * off) * seconds;
  const left = Math.exp(-rate * seconds);
  return [goal + (off + pull) * left, (speed - rate * pull) * left];
}

const stretch = (speed: number) => LONGEST * Math.tanh((Math.abs(speed) * STRETCH) / LONGEST);

export function GlassDrop() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const root = document.documentElement;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const [dim, bright] = [document.createElement('canvas'), document.createElement('canvas')];
    canvas.append(dim, bright); // never shown, but in the page they draw letters as thinly as the page does
    let lens: Lens | null = null;

    /** The middle of the chip it carries, and the chip's size. */
    const chip = { x: new Glide(), y: new Glide(), w: new Glide(), h: new Glide() };
    let [swell, swelling, lit, lighting] = [0, 0, 0, 0];
    let [frame, last] = [0, 0];
    let phase: 'held' | 'going' | 'landing' = 'held';
    /** The options on show, and the part of the page the canvas covers. */
    let items: () => Element[] = () => [];
    let area = new DOMRect();
    /** The option it's going to, looked up each time: a new page brings a new sidebar. */
    let target: () => Element | null = () => null;
    let start = { x: 0, y: 0 };
    let edges = { from: [0, 0, 0, 0], to: [0, 0, 0, 0] };
    /** How brightly the option it's leaving was lit when it set off. */
    let leaving = 1;
    let looks: { rest: Look; chosen: Look };
    let colours = { chip: [0, 0, 0, 0], fill: [0, 0, 0, 0], rim: [0, 0, 0] };
    /** Where the drop stands in for the chip: a set of tabs, or the root for the sidebar. */
    let home: Element | null = null;
    let repainted = false;

    const settle = () => {
      cancelAnimationFrame(frame);
      frame = swell = swelling = lit = lighting = 0;
      delete canvas.dataset.on;
      home?.removeAttribute('data-glass');
      home = null;
    };

    const edgesOf = (item: Element) => {
      const r = item.getBoundingClientRect();
      return [r.left - area.x, r.top - area.y, r.right - area.x, r.bottom - area.y];
    };

    /** Under the glass the real chip is put back, ready for when the glass has gone. */
    const land = () => {
      phase = 'landing';
      home?.setAttribute('data-glass', 'landing');
    };

    const picture = () => {
      if (!home) return; // an icon that loaded too late
      const all = items();
      paint(dim, area, all, looks.rest, picture);
      paint(bright, area, all, looks.chosen, picture);
      lens!.picture(dim, bright);
    };

    const run = (ms: number) => {
      const to = target();
      const r = to?.getBoundingClientRect();
      if (!to || !r?.width) return settle();
      // A page being built can hold up a frame. The drop waits for it rather than jumping ahead.
      const seconds = Math.min(0.025, Math.max(0, (ms - last) / 1000));
      last = ms;

      const goal = { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height };
      if (phase !== 'held') for (const k of AXES) chip[k].step(goal[k], seconds);
      const left = Math.hypot(goal.x - chip.x.at, goal.y - chip.y.at);
      const arrived = phase !== 'held' && left < 3;
      [lit, lighting] = follow(lit, lighting, arrived ? 1 : 0, SWELL, seconds);
      if (phase === 'going' && lit > 0.6) land();
      [swell, swelling] = follow(swell, swelling, phase === 'landing' ? 0 : 1, SWELL, seconds);
      if (phase === 'landing' && swell < 0.02) return settle();

      // The new choice looks a little different once the page has made it.
      if (phase !== 'held' && !repainted && to.matches('[data-active]')) {
        repainted = true;
        picture();
        edges.to = edgesOf(to);
      }

      const [w, h] = [chip.w.at, chip.h.at];
      const full = [w + 2 * GROW * swell, h + 2 * GROW * swell];
      const gone = Math.min(1, Math.hypot(chip.x.at - start.x, chip.y.at - start.y) / (Math.hypot(goal.x - start.x, goal.y - start.y) || 1));
      lens!.draw({
        ...colours,
        ...edges,
        box: [chip.x.at - area.x, chip.y.at - area.y, (full[0] + stretch(chip.x.speed)) / 2, (full[1] + stretch(chip.y.speed)) / 2],
        radius: CHIP_RADIUS + (full[1] / 2 - CHIP_RADIUS) * swell,
        swell,
        // The words grow no more than the glass does, so none are pushed out of it.
        zoom: 1 + swell * Math.min(0.12, (2 * GROW) / w),
        alpha: phase === 'landing' ? Math.min(1, swell * 6) : 1,
        lit: [leaving * (1 - Math.min(1, gone * 1.6)), lit],
      });
      frame = requestAnimationFrame(run);
    };

    /** What a press or a click is on, if the drop serves it. */
    const optionAt = (e: MouseEvent) => {
      // A modified click opens a new tab.
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || still.matches || !lens || lens.lost()) return null;
      const to = (e.target as Element).closest('.mn-tab:not(:disabled), a.mn-nav-item[href]');
      const nav = !!to?.matches('.mn-nav-item');
      const group = to?.closest(nav ? '.mn-side' : TABS);
      const chosen = group?.querySelector(nav ? '.mn-nav-item[data-active]' : '.mn-tab[data-active]');
      return to && group && chosen && chosen !== to ? { to, nav, group, chosen } : null;
    };
    type Option = NonNullable<ReturnType<typeof optionAt>>;

    /** The chosen chip becomes glass where it is. One already on its way in the same place carries on. */
    const lift = ({ to, nav, group, chosen }: Option) => {
      if (home === (nav ? root : group)) return;
      settle();
      home = nav ? root : group;
      const r = chosen.getBoundingClientRect();
      chip.x.place(r.x + r.width / 2);
      chip.y.place(r.y + r.height / 2);
      chip.w.place(r.width);
      chip.h.place(r.height);
      phase = 'held';
      leaving = 1;
      start = { x: chip.x.at, y: chip.y.at };
      target = () => (chosen.isConnected ? chosen : null);

      items = () => [...(nav ? document : group).querySelectorAll(nav ? '.mn-side .mn-nav-item, .mn-side .mn-nav-label' : '.mn-tab')];
      const all = items();
      const rects = all.map((item) => item.getBoundingClientRect());
      const x = Math.min(...rects.map((r) => r.left)) - ROOM;
      const y = Math.min(...rects.map((r) => r.top)) - ROOM;
      area = new DOMRect(x, y, Math.max(...rects.map((r) => r.right)) + ROOM - x, Math.max(...rects.map((r) => r.bottom)) + ROOM - y);
      Object.assign(canvas.style, { left: `${x}px`, top: `${y}px`, width: `${area.width}px`, height: `${area.height}px` });
      edges = { from: edgesOf(chosen), to: [0, 0, 0, 0] };

      const resting = all.find((item) => item !== chosen && !item.matches(':hover, .mn-nav-label')) ?? to;
      looks = { rest: lookOf(resting), chosen: lookOf(chosen) };
      const style = getComputedStyle(canvas);
      const read = (name: string) => style.getPropertyValue(name).trim().split(/\s+/).map(Number);
      const rgb = (name: string) => read(name).map((n) => n / 255);
      colours = {
        chip: [...rgb('--glass-chip'), read('--glass-chip-edge')[0]],
        fill: [...rgb('--glass-fill'), read('--glass-rim-light')[0]],
        rim: rgb('--glass-rim'),
      };
      picture();

      home.setAttribute('data-glass', 'moving');
      canvas.dataset.on = '';
      last = performance.now();
      run(last);
    };

    const onPress = (e: PointerEvent) => {
      const option = optionAt(e);
      if (option) lift(option);
    };

    const onClick = (e: MouseEvent) => {
      // detail is 0 for a click the keyboard made.
      const option = e.detail ? optionAt(e) : null;
      if (!option) return;
      lift(option);
      const { to, nav, chosen } = option;
      leaving = phase === 'held' ? 1 : lit;
      lit = lighting = 0;
      start = { x: chip.x.at, y: chip.y.at };
      edges = { from: edgesOf(chosen), to: edgesOf(to) };
      const href = to.getAttribute('href');
      target = nav ? () => document.querySelector(`.mn-side .mn-nav-item[href="${href}"]`) : () => (to.isConnected ? to : null);
      repainted = false;
      phase = 'going';
      home!.setAttribute('data-glass', 'moving');
    };

    // Let go somewhere else, and the click never comes: the glass sinks back into the chip it was.
    const onRelease = () => {
      if (home) requestAnimationFrame(() => phase === 'held' && land());
    };

    // The shader compiles in a quiet moment, not on the first press.
    const quiet = setTimeout(() => (lens = createLens(canvas)), 300);
    const on = { capture: true } as const;
    document.addEventListener('pointerdown', onPress, on);
    document.addEventListener('click', onClick, on);
    document.addEventListener('pointerup', onRelease, on);
    document.addEventListener('pointercancel', settle, on);
    // Any key ends it: what a key does is simply there. So does scrolling, which moves the words.
    document.addEventListener('keydown', settle, on);
    document.addEventListener('wheel', settle, { capture: true, passive: true });
    return () => {
      clearTimeout(quiet);
      settle();
      canvas.replaceChildren();
      document.removeEventListener('pointerdown', onPress, on);
      document.removeEventListener('click', onClick, on);
      document.removeEventListener('pointerup', onRelease, on);
      document.removeEventListener('pointercancel', settle, on);
      document.removeEventListener('keydown', settle, on);
      document.removeEventListener('wheel', settle, on);
    };
  }, []);

  return <canvas className="mn-glass" ref={ref} aria-hidden />;
}
