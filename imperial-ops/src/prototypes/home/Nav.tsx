/* The sidebar's pages, with a drop of glass that marks where you are. It runs to whatever you
 * point at, swelling and stretching on the way and magnifying the words it passes over, then
 * settles flat. The drop holds its own copy of the list, enlarged, and the real one is cut away
 * underneath, so it looks through the glass in every browser. */

import { useEffect, useRef } from 'react';
import { House } from 'lucide-react';
import { PAGES } from './data';

/** How far in the icons sit. */
const ICON = 14;

const ITEMS = [{ id: 'home', label: 'Home', icon: House, href: '#/' }, ...PAGES];

export function Nav() {
  const list = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = list.current!;
    const drop = nav.querySelector<HTMLElement>('.hs-drop')!;
    const through = nav.querySelector<HTMLElement>('.hs-through')!;
    const items = nav.querySelector<HTMLElement>('.hs-items')!;
    const home = items.querySelector<HTMLElement>('[data-active]')!;
    const still = matchMedia('(prefers-reduced-motion: reduce)');

    let y = home.offsetTop;
    let speed = 0;
    let swell = 0;
    let to = y;
    let last = 0;
    let frame = 0;

    const place = () => {
      const [cx, cy] = [home.offsetWidth / 2, home.offsetHeight / 2];
      const pull = Math.min(0.4, Math.abs(speed) / 2600);
      const sx = 1 + swell * 0.05 - pull * 0.08;
      const sy = 1 + swell * 0.26 + pull;
      const zoom = 1 + swell * 0.16;
      drop.style.transform = `translateY(${y}px) scale(${sx}, ${sy})`;
      // Undo the drop's own stretch, then enlarge: across from the icon, so nothing slides off the
      // left, and up and down from the drop's middle.
      through.style.transform = `matrix(${zoom / sx}, 0, 0, ${zoom / sy}, ${cx + (ICON - cx) / sx - (zoom / sx) * ICON}, ${cy - (zoom / sy) * (y + cy)})`;
      items.style.setProperty('--from', `${y + cy - cy * sy}px`);
      items.style.setProperty('--to', `${y + cy + cy * sy}px`);
    };
    const run = (ms: number) => {
      const step = Math.min(0.033, Math.max(0.001, (ms - last) / 1000));
      last = ms;
      speed += ((to - y) * 260 - speed * 25) * step;
      y += speed * step;
      const moving = Math.abs(to - y) > 1.5 || Math.abs(speed) > 24;
      swell += ((moving ? 1 : 0) - swell) * Math.min(1, step * (moving ? 22 : 11));
      frame = moving || swell > 0.01 ? requestAnimationFrame(run) : 0;
      if (!frame) {
        y = to;
        speed = swell = 0;
      }
      place();
    };
    const go = (item: HTMLElement, atOnce: boolean) => {
      to = item.offsetTop;
      if (atOnce || still.matches) {
        cancelAnimationFrame(frame);
        frame = speed = swell = 0;
        y = to;
        place();
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(run);
      }
    };
    place();

    const off = new AbortController();
    const { signal } = off;
    const item = (e: Event) => (e.target as HTMLElement).closest<HTMLElement>('a');
    nav.addEventListener('pointerover', (e) => item(e) && go(item(e)!, false), { signal });
    nav.addEventListener('pointerleave', () => go(home, false), { signal });
    // From the keyboard it's simply there.
    nav.addEventListener('focusin', (e) => item(e)?.matches(':focus-visible') && go(item(e)!, true), { signal });
    nav.addEventListener('focusout', () => go(home, true), { signal });
    return () => {
      cancelAnimationFrame(frame);
      off.abort();
    };
  }, []);

  return (
    <nav className="mn-nav" aria-label="Pages" ref={list}>
      <div className="hs-drop" aria-hidden>
        <div className="hs-through">
          {ITEMS.map(({ id, label, icon: Icon }) => (
            <span key={id} className="mn-nav-item">
              <Icon size={16} />
              <span className="mn-nav-text">{label}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="hs-items">
        {ITEMS.map(({ id, label, icon: Icon, href }) => (
          <a key={id} className="mn-nav-item" href={href} data-active={id === 'home' || undefined} aria-current={id === 'home' ? 'page' : undefined}>
            <Icon size={16} />
            <span className="mn-nav-text">{label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}
