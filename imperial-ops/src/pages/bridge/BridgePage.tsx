/* The bridge: a greeting, search, and a way into every page, in the middle of an otherwise empty
 * screen. It has nothing to decide and no state of its own. The counts are the sidebar's own, so
 * the two can't disagree, and they're all it fetches: until they land a shape stands in each one's
 * line, and the rest is here from the first frame. */

import { useRef, useState } from 'react';
import { Bell, CalendarClock, Filter, History, PanelLeftClose, PanelLeftOpen, Search, Siren, Telescope, Users, type LucideIcon } from 'lucide-react';
import { NightScene } from '../../components/Halloween/NightScene';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { Word } from '../../components/Skeleton';
import { COUNT_WIDTH, useNavCounts, type NavCounts } from '../../components/Sidebar/navCounts';
import { useHalloween } from '../../hooks/useHalloween';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useSheen } from '../../hooks/useSheen';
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
  const counts = useNavCounts();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [hideSide, setHideSide] = useState(startCollapsed);
  const [theme, toggleTheme] = useTheme();
  const halloween = useHalloween();
  const rootRef = useRef<HTMLDivElement>(null);
  useSheen(rootRef);

  useKeyboardShortcuts({
    tourOpen: false,
    paletteOpen,
    onTogglePalette: () => setPaletteOpen((shown) => !shown),
    keys: { '[': () => setHideSide((hidden) => !hidden) },
  });

  const pages: { href: string; name: string; Icon: LucideIcon; word?: keyof NavCounts; tone?: string }[] = [
    { href: '#/breaches', name: 'Breaches', Icon: Siren, word: 'open', tone: 'red' },
    { href: '#/signals', name: 'Signals', Icon: Bell },
    { href: '#/refits', name: 'Refits', Icon: CalendarClock, word: 'late', tone: 'orange' },
    { href: '#/directives', name: 'Directives', Icon: Filter, word: 'waiting', tone: 'orange' },
    { href: '#/debrief', name: 'Debrief', Icon: History },
    { href: '#/projection', name: 'Projections', Icon: Telescope },
    { href: '#/clearance', name: 'Clearance', Icon: Users, word: 'summoned' },
  ];

  // "Good afternoon, Admiral." The rank is the first word of the name.
  const date = new Date(now);
  const hour = date.getHours();
  const hello = `${hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}, ${CURRENT_USER.split(' ')[0]}`;

  return (
    <div className="mn hm" ref={rootRef} data-hide-side={hideSide || undefined}>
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
          <nav className="hm-pages" aria-label="Every page" aria-busy={!counts}>
            {pages.map(({ href, name, Icon, word, tone }) => (
              <a key={href} href={href}>
                <span className="hm-tile">
                  <Icon size={20} />
                </span>
                <span className="hm-name">{name}</span>
                {/* The line stays when there are none, so the page is as tall before it knows. */}
                {word && (
                  <span className="hm-count" data-tone={tone} aria-hidden={!counts || undefined}>
                    {!counts && <Word w={COUNT_WIDTH[word]} />}
                    {!!counts?.[word] && (
                      <>
                        <b>{counts[word]}</b> {word}
                      </>
                    )}
                  </span>
                )}
              </a>
            ))}
          </nav>
          {!counts && (
            <span className="mn-sr" role="status">
              Fetching the counts…
            </span>
          )}
        </div>
      </section>

      <BridgePalette open={paletteOpen} onOpenChange={setPaletteOpen} onNavigate={navigate} theme={theme} onToggleTheme={toggleTheme} />
    </div>
  );
}
