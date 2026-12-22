/* The bridge: a greeting, and a way into every page with one line on how that page stands.
 * It has nothing to decide and no state of its own. Each line is read from the page's own data
 * (the same counts the sidebar uses), so it can't say something the page doesn't. */

import { useMemo, useState } from 'react';
import { Bell, CalendarClock, Filter, History, PanelLeftClose, PanelLeftOpen, Siren, Telescope, Users } from 'lucide-react';
import { NightScene } from '../../components/Halloween/NightScene';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import { useNavCounts } from '../../components/Sidebar/navCounts';
import { useHalloween } from '../../hooks/useHalloween';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useTheme } from '../../hooks/useTheme';
import { navigate } from '../../lib/route';
import { CURRENT_USER } from '../directives/data/mockData';
import { useSignalStream } from '../signals/hooks/useSignalStream';
import { tally } from '../signals/model/stream';
import { BridgePalette } from './components/Palette/BridgePalette';
import './BridgePage.css';

export function BridgePage() {
  const { now, signals } = useSignalStream();
  const { hailed } = useMemo(() => tally(signals), [signals]);
  const { open, late, waiting, summoned } = useNavCounts();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [hideSide, setHideSide] = useState(false);
  const [theme, toggleTheme] = useTheme();
  const halloween = useHalloween();

  useKeyboardShortcuts({
    tourOpen: false,
    paletteOpen,
    onTogglePalette: () => setPaletteOpen((shown) => !shown),
    keys: { '[': () => setHideSide((hidden) => !hidden) },
  });

  const pages = [
    { href: '#/breaches', name: 'Breaches', Icon: Siren, line: open ? `${open} open with a crew` : 'Nothing open' },
    { href: '#/signals', name: 'Signals', Icon: Bell, line: `${hailed} reached an officer this hour` },
    { href: '#/refits', name: 'Refits', Icon: CalendarClock, line: late ? `${late} past ${late === 1 ? 'its' : 'their'} planned end` : 'All on time' },
    { href: '#/directives', name: 'Directives', Icon: Filter, line: waiting ? `${waiting} waiting for a decision` : 'Nothing waiting' },
    { href: '#/debrief', name: 'Debrief', Icon: History, line: 'What keeps going wrong, and why' },
    { href: '#/projection', name: 'Projections', Icon: Telescope, line: 'What the next few weeks should hold' },
    { href: '#/clearance', name: 'Clearance', Icon: Users, line: summoned ? `${summoned} ${summoned === 1 ? 'summons' : 'summonses'} not accepted yet` : 'Who can see what' },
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
          <header>
            <h1>{hello}</h1>
            <p className="hm-date">{date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </header>
          <nav className="hm-cards" aria-label="Every page">
            {pages.map(({ href, name, Icon, line }) => (
              <a key={href} className="hm-card" href={href}>
                <Icon size={16} />
                <span className="hm-name">{name}</span>
                <span className="hm-line">{line}</span>
              </a>
            ))}
          </nav>
        </div>
      </section>

      <BridgePalette open={paletteOpen} onOpenChange={setPaletteOpen} onNavigate={navigate} theme={theme} onToggleTheme={toggleTheme} />
    </div>
  );
}
