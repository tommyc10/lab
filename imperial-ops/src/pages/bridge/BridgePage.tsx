/* The bridge: a greeting, search, and a way into every page, in the middle of an otherwise empty
 * screen. It has nothing to decide and no state of its own. The counts are the sidebar's own, so
 * the two can't disagree. */

import { useState } from 'react';
import { Bell, CalendarClock, Filter, History, PanelLeftClose, PanelLeftOpen, Search, Siren, Telescope, Users } from 'lucide-react';
import { NightScene } from '../../components/Halloween/NightScene';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { useNavCounts } from '../../components/Sidebar/navCounts';
import { useHalloween } from '../../hooks/useHalloween';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useTheme } from '../../hooks/useTheme';
import { navigate } from '../../lib/route';
import { CURRENT_USER } from '../directives/data/mockData';
import { useSignalStream } from '../signals/hooks/useSignalStream';
import { BridgePalette } from './components/Palette/BridgePalette';
import { SearchGlow } from './components/SearchGlow/SearchGlow';
import './BridgePage.css';

export function BridgePage({
  startCollapsed,
}: {
  /** Start with the sidebar collapsed. Read once, when the page mounts. */
  startCollapsed: boolean;
}) {
  const { now } = useSignalStream(); // the live clock, so the greeting moves on if the page is left open
  const { open, late, waiting, summoned } = useNavCounts();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [hideSide, setHideSide] = useState(startCollapsed);
  const [theme, toggleTheme] = useTheme();
  const halloween = useHalloween();

  useKeyboardShortcuts({
    tourOpen: false,
    paletteOpen,
    onTogglePalette: () => setPaletteOpen((shown) => !shown),
    keys: { '[': () => setHideSide((hidden) => !hidden) },
  });

  const pages = [
    { href: '#/breaches', name: 'Breaches', Icon: Siren, n: open, word: 'open', tone: 'red' },
    { href: '#/signals', name: 'Signals', Icon: Bell },
    { href: '#/refits', name: 'Refits', Icon: CalendarClock, n: late, word: 'late', tone: 'orange' },
    { href: '#/directives', name: 'Directives', Icon: Filter, n: waiting, word: 'waiting', tone: 'amber' },
    { href: '#/debrief', name: 'Debrief', Icon: History },
    { href: '#/projection', name: 'Projections', Icon: Telescope },
    { href: '#/clearance', name: 'Clearance', Icon: Users, n: summoned, word: 'summoned' },
  ];

  // "Good afternoon, Admiral." The rank is the first word of the name.
  const date = new Date(now);
  const hour = date.getHours();
  const hello = `${hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}, ${CURRENT_USER.split(' ')[0]}`;

  return (
    <div className="mn hm" data-hide-side={hideSide || undefined}>
      <Sidebar hidden={hideSide} page="bridge" onOpenPalette={() => setPaletteOpen(true)} theme={theme} onToggleTheme={toggleTheme} />

      <section className="mn-detail hm-pane">
        {halloween && <NightScene variant="ground" />}
        <button
          className="mn-icon-btn hm-side-toggle"
          onClick={() => setHideSide((hidden) => !hidden)}
          aria-pressed={!hideSide}
          aria-label="Sidebar"
          title={`${hideSide ? 'Show' : 'Hide'} sidebar  [`}
        >
          {hideSide ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
        </button>

        <div className="hm-page">
          <h1>{hello}</h1>
          <p className="hm-date">{date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <button type="button" className="hm-search" onClick={() => setPaletteOpen(true)}>
            <SearchGlow />
            <Search size={17} />
            <span>Search or jump to…</span>
            <kbd>⌘K</kbd>
          </button>
          <nav className="hm-pages" aria-label="Every page">
            {pages.map(({ href, name, Icon, n, word, tone }) => (
              <a key={href} href={href}>
                <span className="hm-tile">
                  <Icon size={20} />
                </span>
                <span className="hm-name">{name}</span>
                {!!n && (
                  <span className="hm-count" data-tone={tone}>
                    <b>{n}</b> {word}
                  </span>
                )}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <BridgePalette open={paletteOpen} onOpenChange={setPaletteOpen} onNavigate={navigate} theme={theme} onToggleTheme={toggleTheme} />
    </div>
  );
}
