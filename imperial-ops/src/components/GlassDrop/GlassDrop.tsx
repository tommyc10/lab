/* A drop of glass that carries the chosen chip from one option to the next: switching a filter or
 * a segmented control, or moving between pages in the sidebar. Rendered once, by the app.
 *
 * It exists only while something is moving. On a click it lifts off the old choice, swells, magnifies
 * the words it passes over, lands on the new one and fades into the ordinary chip. At rest there is
 * no glass, so no page or tab needs to know about it.
 *
 * A choice made from the keyboard is simply there, and so is every choice with reduced motion. */

import { useEffect, useRef } from 'react';
import './GlassDrop.css';

/** The replay's own controls already slide their chip. */
const TABS = '.mn-tabs:not(.ol-thumbed)';

const STIFFNESS = 520;
const DAMPING = 38;

export function GlassDrop() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const drop = ref.current!;
    const words = drop.firstElementChild as HTMLElement;
    const root = document.documentElement;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    /** Where the drop is, how fast it's going, and how swollen it is (0 to 1). */
    const at = { x: 0, y: 0, w: 0, h: 0 };
    const speed = { x: 0, y: 0, w: 0, h: 0 };
    let swell = 0;
    let last = 0;
    let frame = 0;
    /** The chip it's heading for, looked up each frame: a new page brings a new sidebar. */
    let target: () => Element | null = () => null;
    /** The tabs whose own chip is hidden while the drop stands in for it. */
    let tabs: Element | null = null;
    let nav = false;

    const settle = () => {
      cancelAnimationFrame(frame);
      frame = swell = 0;
      Object.assign(speed, { x: 0, y: 0, w: 0, h: 0 });
      delete drop.dataset.on;
      tabs?.removeAttribute('data-glass');
      root.removeAttribute('data-mn-glass');
      tabs = null;
    };

    const run = (ms: number) => {
      const to = target()?.getBoundingClientRect();
      if (!to?.width) return settle();
      const step = Math.min(0.033, Math.max(0.001, (ms - last) / 1000));
      last = ms;
      const goal = { x: to.x, y: to.y, w: to.width, h: to.height };
      let moving = false;
      for (const k of ['x', 'y', 'w', 'h'] as const) {
        speed[k] += ((goal[k] - at[k]) * STIFFNESS - speed[k] * DAMPING) * step;
        at[k] += speed[k] * step;
        moving ||= Math.abs(goal[k] - at[k]) > 1 || Math.abs(speed[k]) > 30;
      }
      swell += ((moving ? 1 : 0) - swell) * Math.min(1, step * 24);
      if (!moving && swell < 0.03) return settle();

      const [w, h] = [at.w + swell * 6, at.h + swell * 8];
      const [x, y] = [at.x - swell * 3, at.y - swell * 4];
      drop.style.width = `${w}px`;
      drop.style.height = `${h}px`;
      drop.style.borderRadius = `${7 + swell * (h / 2 - 7)}px`;
      drop.style.transform = `translate(${x}px, ${y}px)`;
      // Enlarge the words around the drop's middle, or around the icon in the sidebar's long rows.
      const zoom = 1 + swell * 0.12;
      const [cx, cy] = [at.x + (nav ? 18 : at.w / 2), at.y + at.h / 2];
      words.style.transform = `translate(${cx + zoom * (goal.x - cx) - x}px, ${cy + zoom * (goal.y - cy) - y}px) scale(${zoom})`;
      frame = requestAnimationFrame(run);
    };

    const onClick = (e: MouseEvent) => {
      // detail is 0 for a click the keyboard made. A modified click opens a new tab.
      if (!e.detail || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || still.matches) return;
      const to = (e.target as Element).closest('.mn-tab, a.mn-nav-item[href]');
      if (!to) return;
      const isNav = to.matches('.mn-nav-item');
      const group = to.closest(isNav ? '.mn-side' : TABS);
      const from = group?.querySelector(isNav ? '.mn-nav-item[data-active]' : '.mn-tab[data-active]');
      if (!group || !from || from === to) return;

      // Clicked again on the way: carry on from where the drop is. Otherwise lift off the old choice.
      const midway = frame && nav === isNav && (isNav || tabs === group);
      if (!midway) {
        settle();
        const r = from.getBoundingClientRect();
        Object.assign(at, { x: r.x, y: r.y, w: r.width, h: r.height });
      }
      nav = isNav;
      const href = to.getAttribute('href');
      target = isNav ? () => document.querySelector(`.mn-side .mn-nav-item[href="${href}"]`) : () => (to.isConnected ? to : null);

      // The drop's own copy of the words, laid out around the one it's going to.
      const origin = to.getBoundingClientRect();
      words.replaceChildren(
        ...[...group.querySelectorAll(isNav ? '.mn-nav-item, .mn-nav-label' : '.mn-tab')].map((item) => {
          const copy = item.cloneNode(true) as HTMLElement;
          const r = item.getBoundingClientRect();
          const { font, letterSpacing, padding, gap } = getComputedStyle(item);
          copy.removeAttribute('id');
          copy.removeAttribute('data-active');
          Object.assign(copy.style, { font, letterSpacing, padding, gap, left: `${r.x - origin.x}px`, top: `${r.y - origin.y}px`, width: `${r.width}px`, height: `${r.height}px` });
          return copy;
        }),
      );

      if (isNav) root.dataset.mnGlass = '';
      else (tabs = group).setAttribute('data-glass', '');
      drop.dataset.on = '';
      if (!frame) {
        last = performance.now();
        run(last);
      }
    };

    // Any key ends it: what a key does is simply there.
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', settle, true);
    return () => {
      settle();
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', settle, true);
    };
  }, []);

  return (
    <div className="mn-glass" ref={ref} aria-hidden inert>
      <div className="mn-glass-words" />
    </div>
  );
}
