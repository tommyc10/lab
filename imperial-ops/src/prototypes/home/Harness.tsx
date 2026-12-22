/* Throwaway: the home page with a plain sidebar, and a picker to try each time of day and what
 * happens when something goes wrong. Links open the matching page in the real app. */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { TIMES, timeNow, type Time } from './data';
import { Home } from './Home';
import { Nav } from './Nav';
import { paintSky } from './sky';
import '../bridge/picker.css';
import './home.css';

const asked = new URLSearchParams(location.search);

export function Harness() {
  const [theme, toggleTheme] = useTheme();
  const [time, setTime] = useState<Time>(() => TIMES.find((t) => t.toLowerCase() === asked.get('t')) ?? timeNow());
  const [clouded, setClouded] = useState(asked.has('wrong'));

  const canvas = useRef<HTMLCanvasElement>(null);
  const sky = useRef<ReturnType<typeof paintSky>>(null);
  useEffect(() => {
    sky.current = paintSky(canvas.current!);
    return () => sky.current?.stop();
  }, []);
  useEffect(() => {
    sky.current?.show(theme === 'light' ? 'light' : 'dark', time, clouded);
    history.replaceState(null, '', `?t=${time.toLowerCase()}${clouded ? '&wrong' : ''}`);
  }, [theme, time, clouded]);

  // A link to a page leaves for the real app.
  useEffect(() => {
    const leave = () => location.hash.length > 2 && location.assign(`/${location.hash}`);
    window.addEventListener('hashchange', leave);
    return () => window.removeEventListener('hashchange', leave);
  }, []);

  return (
    <div className="mn hs" data-time={time}>
      <canvas className="hs-sky" ref={canvas} aria-hidden />
      <aside className="mn-side" data-glass>
        <div className="mn-brand">Operations</div>
        <Nav />
        <button className="mn-icon-btn hs-theme" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </aside>
      <main className="hs-pane">
        <Home time={time} clouded={clouded} />
      </main>
      <Picker time={time} onTime={setTime} clouded={clouded} onClouded={() => setClouded((c) => !c)} />
    </div>
  );
}

/** Harness chrome, not part of the page. */
function Picker({ time, onTime, clouded, onClouded }: { time: Time; onTime: (t: Time) => void; clouded: boolean; onClouded: () => void }) {
  const nav = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>('[data-active]');
    if (!el || !highlight.current) return;
    highlight.current.style.width = `${el.offsetWidth}px`;
    highlight.current.style.transform = `translateX(${el.offsetLeft}px)`;
  }, [time]);

  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => nav.current?.setAttribute('data-ready', '')));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <nav className="proto-picker" aria-label="Try the page" ref={nav}>
      <span className="proto-picker-highlight" aria-hidden ref={highlight} />
      {TIMES.map((t) => (
        <button key={t} className="proto-picker-item" data-active={t === time || undefined} aria-current={t === time || undefined} onClick={() => onTime(t)}>
          {t}
        </button>
      ))}
      <span className="proto-picker-divider" aria-hidden />
      <button className="proto-picker-item" aria-pressed={clouded} onClick={onClouded}>
        {clouded ? 'Clear it up' : 'Something goes wrong'}
      </button>
    </nav>
  );
}
