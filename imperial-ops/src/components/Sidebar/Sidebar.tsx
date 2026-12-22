/* The sidebar every page shares: brand, ⌘K button, the pages, your pinned crews, the commander
 * pages, the aide's dock (Aide.tsx), then the signed-in user, the tour and the theme switch.
 *
 * The pages are grouped by the question you come with:
 *
 *   (none)   Bridge             where to start: a way into every page
 *   Live     Breaches, Signals, Refits     what's happening now
 *   Tuning   Directives, Debrief, Projection            cutting the chatter, and the evidence for it
 *   Pinned   your crews, on every page
 *   Command    Clearance, Ship’s log    rare, so pushed to the bottom
 *
 * A count shows only when it asks something of a person ("4 waiting"), and only its number
 * takes a status colour. Each page's G-chord (G I: Breaches) is in its tooltip.
 * Whatever a page wants under the pins comes in as children. */

import type { ComponentType, ReactNode } from 'react';
import { Menu } from '@base-ui/react/menu';
import { Bell, BookText, CalendarClock, CircleHelp, Filter, History, House, LogOut, Moon, Search, Siren, Sun, Telescope, Users } from 'lucide-react';
import { goKey, navigate, type PageId } from '../../lib/route';
import { endSession } from '../../lib/session';
import { AideDock } from '../Aide/Aide';
import { BrandMark } from '../BrandMark';
import type { Theme } from '../../hooks/useTheme';
import type { Pin } from '../../pages/directives/hooks/usePinnedCrews';
import { useNavCounts } from './navCounts';
import { PinnedCrews } from './PinnedCrews';
import '../../pages/directives/components/DirectiveList/SortMenu.css';
import './Sidebar.css';

type Tone = 'red' | 'orange' | 'amber';

interface Item {
  /** The page it opens. The Ship’s log isn't built yet. */
  page?: PageId;
  label: string;
  Icon: ComponentType<{ size?: number }>;
  count?: { n: number; word?: string; tone?: Tone; title: string };
}

export function Sidebar({
  hidden,
  page,
  onOpenPalette,
  onStartTour,
  theme,
  onToggleTheme,
  activePin,
  onPin,
  children,
}: {
  hidden: boolean;
  /** The page that's showing, to mark it in the navigation. */
  page: PageId;
  onOpenPalette: () => void;
  /** A page with no tour leaves this out, and the button with it. */
  onStartTour?: () => void;
  theme: Theme;
  onToggleTheme: () => void;
  /** The Directives page: the crew it's filtered to, and filtering in place when a pin is picked. */
  activePin?: Pin | null;
  onPin?: (pin: Pin) => void;
  children?: ReactNode;
}) {
  const counts = useNavCounts();

  const START: Item[] = [
    { page: 'bridge', label: 'Bridge', Icon: House },
  ];
  const LIVE: Item[] = [
    { page: 'breaches', label: 'Breaches', Icon: Siren, count: counts.open ? { n: counts.open, word: 'open', tone: 'red', title: `${counts.open} real breaches with the crew now` } : undefined },
    { page: 'signals', label: 'Signals', Icon: Bell },
    { page: 'refits', label: 'Refits', Icon: CalendarClock, count: counts.late ? { n: counts.late, word: 'late', tone: 'orange', title: `${counts.late} past their planned end` } : undefined },
  ];
  const TUNING: Item[] = [
    { page: 'directives', label: 'Directives', Icon: Filter, count: counts.waiting ? { n: counts.waiting, word: 'waiting', tone: 'amber', title: `${counts.waiting} petitioned directives waiting for a decision` } : undefined },
    { page: 'debrief', label: 'Debrief', Icon: History },
    { page: 'projection', label: 'Projections', Icon: Telescope },
  ];
  const COMMAND: Item[] = [
    { page: 'clearance', label: 'Clearance', Icon: Users, count: counts.summoned ? { n: counts.summoned, word: 'summoned', title: `${counts.summoned} summonses not accepted yet` } : undefined },
    { label: 'Ship’s log', Icon: BookText },
  ];

  const row = ({ page: to, label, Icon, count }: Item) => {
    const key = to && goKey(to);
    return (
      <a
        key={label}
        className="mn-nav-item"
        href={to ? (to === 'bridge' ? '#/' : `#/${to}`) : undefined}
        data-active={(to && to === page) || undefined}
        aria-current={to === page ? 'page' : undefined}
        title={key ? `${label}  G ${key}` : undefined}
      >
        <Icon size={16} />
        <span className="mn-nav-text">{label}</span>
        {count && (
          <span className="mn-nav-count" data-tone={count.tone} title={count.title}>
            <b>{count.n}</b>
            {count.word && ` ${count.word}`}
          </span>
        )}
      </a>
    );
  };

  const section = (id: string, label: string, items: Item[]) => (
    <section className="mn-nav-section" aria-labelledby={`mn-nav-${id}`}>
      <div className="mn-nav-label" id={`mn-nav-${id}`}>
        {label}
      </div>
      {items.map(row)}
    </section>
  );

  return (
    <aside className="mn-side" inert={hidden}>
      <a className="mn-brand" href="#/" aria-label="Imperial Ops, bridge">
        <BrandMark />
        Imperial Ops
      </a>

      <button className="mn-jump" onClick={onOpenPalette} data-tour="jump">
        <Search size={14} />
        <span>Search or jump to…</span>
        <kbd>⌘K</kbd>
      </button>

      {/* Scrolls on a short window; the commander pages and you stay put. */}
      <div className="mn-side-body">
        <nav className="mn-nav" aria-label="Pages">
          {START.map(row)}
          {section('live', 'Live', LIVE)}
          {section('tuning', 'Tuning', TUNING)}
        </nav>
        <PinnedCrews activePin={activePin} onPin={onPin} hint={page === 'directives'} />
        {children}
      </div>

      <nav className="mn-nav mn-nav-command" aria-label="Command">
        {section('command', 'Command', COMMAND)}
      </nav>

      <AideDock />

      <div className="mn-user">
        {/* You: a menu with who you're signed in as, and signing out of the app (not the
            Imperial ident net, so "Continue as" brings you straight back). */}
        <Menu.Root>
          <Menu.Trigger className="mn-user-me" aria-label="Admiral Piett, account">
            <div className="mn-avatar">AP</div>
            <div className="mn-user-text">
              <div>Admiral Piett</div>
              <div className="mn-subtle">Directive governor</div>
            </div>
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner side="top" sideOffset={6} align="start">
              <Menu.Popup className="mn-menu">
                <div className="mn-menu-label">piett@imperial.ops</div>
                <Menu.Item
                  className="mn-menu-item"
                  onClick={() => {
                    endSession();
                    navigate('#/login');
                  }}
                >
                  <LogOut size={13} />
                  <span>Sign out</span>
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
        {onStartTour && (
          <button className="mn-icon-btn" onClick={onStartTour} aria-label="Take the tour" title="Take the tour  ?">
            <CircleHelp size={15} />
          </button>
        )}
        <button
          className="mn-icon-btn mn-theme-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>
    </aside>
  );
}
