/* Throwaway: a plain sidebar, one home page at a time in the pane, and the picker to flip
 * between them. Links open the matching page in the real app. */

import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import { Activity, CalendarClock, History, House, ListFilter, Moon, Siren, Sun, TrendingUp, Users } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { FrontPage } from './variants/FrontPage';
import { Index } from './variants/Index';
import { Now } from './variants/Now';
import { Sheets } from './variants/Sheets';
import { Threads } from './variants/Threads';
import '../bridge/picker.css';
import './home.css';

const VARIANTS: { name: string; View: ComponentType }[] = [
  { name: 'Index', View: Index },
  { name: 'Front page', View: FrontPage },
  { name: 'Threads', View: Threads },
  { name: 'Sheets', View: Sheets },
  { name: 'Now', View: Now },
];

const PAGES = [
  { label: 'Incidents', icon: Siren, href: '#/breaches' },
  { label: 'Alerts', icon: Activity, href: '#/signals' },
  { label: 'Maintenance', icon: CalendarClock, href: '#/refits' },
  { label: 'Rules', icon: ListFilter, href: '#/directives' },
  { label: 'Review', icon: History, href: '#/debrief' },
  { label: 'Forecast', icon: TrendingUp, href: '#/projection' },
  { label: 'People', icon: Users, href: '#/clearance' },
];

const typing = (el: EventTarget | null) => el instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);

export function Harness() {
  const [theme, toggleTheme] = useTheme();
  const [current, setCurrent] = useState(() => {
    const v = Number(new URLSearchParams(location.search).get('v'));
    return v >= 1 && v <= VARIANTS.length ? v - 1 : 0;
  });
  const [mount, setMount] = useState(0);

  // A link to a page leaves for the real app.
  useEffect(() => {
    const leave = () => location.hash.length > 2 && location.assign(`/${location.hash}`);
    window.addEventListener('hashchange', leave);
    return () => window.removeEventListener('hashchange', leave);
  }, []);

  const pick = (i: number) => {
    setCurrent(i);
    setMount((m) => m + 1);
    history.replaceState(null, '', `?v=${i + 1}`);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= VARIANTS.length) pick(n - 1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const { View } = VARIANTS[current]!;
  return (
    <div className="mn hp">
      <aside className="mn-side">
        <div className="mn-brand">Operations</div>
        <nav className="mn-nav" aria-label="Pages">
          <a className="mn-nav-item" data-active href="#/" aria-current="page">
            <House size={16} />
            <span className="mn-nav-text">Home</span>
          </a>
          {PAGES.map(({ label, icon: Icon, href }) => (
            <a key={label} className="mn-nav-item" href={href}>
              <Icon size={16} />
              <span className="mn-nav-text">{label}</span>
            </a>
          ))}
        </nav>
        <button className="mn-icon-btn hp-theme" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </aside>
      <main className="mn-detail hp-pane">
        <View key={`${current}-${mount}`} />
      </main>
      <Picker names={VARIANTS.map((v) => v.name)} current={current} onPick={pick} onReplay={() => setMount((m) => m + 1)} />
    </div>
  );
}

/** Harness chrome, not part of any version. */
function Picker({ names, current, onPick, onReplay }: { names: string[]; current: number; onPick: (i: number) => void; onReplay: () => void }) {
  const nav = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>('[data-active]');
    if (!el || !highlight.current) return;
    highlight.current.style.width = `${el.offsetWidth}px`;
    highlight.current.style.transform = `translateX(${el.offsetLeft}px)`;
  }, [current]);

  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => nav.current?.setAttribute('data-ready', '')));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <nav className="proto-picker" aria-label="Home page versions" ref={nav}>
      <span className="proto-picker-highlight" aria-hidden ref={highlight} />
      {names.map((name, i) => (
        <button key={name} className="proto-picker-item" data-active={i === current || undefined} aria-current={i === current || undefined} onClick={() => onPick(i)}>
          {name}
        </button>
      ))}
      <span className="proto-picker-divider" aria-hidden />
      <button className="proto-picker-item proto-picker-replay" aria-label="Start this version again" onClick={onReplay}>
        ↻
      </button>
    </nav>
  );
}
