/* The ⌘K command menu on this page: the stream's controls, the feed's tabs and the way to
 * the other pages, without the mouse. cmdk handles the search and arrow keys; the look is
 * shared with the other pages' menus (styles/palette.css). */

import { Command } from 'cmdk';
import { CalendarClock, CircleHelp, Filter, History, Moon, Search, Siren, Sun, Telescope, Users } from 'lucide-react';
import { HalloweenCommand } from '../../../../components/Halloween/HalloweenCommand';
import { ShortcutsCommand } from '../../../../components/Shortcuts/ShortcutsCommand';
import type { Theme } from '../../../../hooks/useTheme';
import { FEED_TABS } from '../../model/labels';
import type { FeedFilter } from '../../model/types';

export function SignalsPalette({
  open,
  onOpenChange,
  live,
  preview,
  onToggleLive,
  onTogglePreview,
  onFilter,
  onNavigate,
  theme,
  onToggleTheme,
  onStartTour,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  live: boolean;
  preview: boolean;
  onToggleLive: () => void;
  onTogglePreview: () => void;
  onFilter: (filter: FeedFilter) => void;
  /** Go to another page, e.g. '#/directives'. */
  onNavigate: (to: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
  onStartTour: () => void;
}) {
  /** Run a command, then close the palette. */
  const run = (fn: () => void) => () => {
    fn();
    onOpenChange(false);
  };

  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Command menu"
      className="mn-palette"
      overlayClassName="mn-palette-overlay"
      contentClassName="mn-palette-content"
    >
      <div className="mn-palette-search">
        <Search size={16} />
        <Command.Input placeholder="Run a command…" />
      </div>
      <Command.List className="mn-palette-list">
        <Command.Empty className="mn-palette-empty">No results</Command.Empty>

        <Command.Group heading="Stream">
          <Command.Item value="stream pause live resume play" onSelect={run(onToggleLive)}>
            {live ? 'Pause the stream' : 'Go back to live'}
            <kbd>Space</kbd>
          </Command.Item>
          <Command.Item value="stream preview petitioned directives what would be hidden" onSelect={run(onTogglePreview)}>
            {preview ? 'Stop previewing petitioned directives' : 'Preview petitioned directives'}
            <kbd>P</kbd>
          </Command.Item>
        </Command.Group>

        <Command.Group heading="Show">
          {FEED_TABS.map((tab) => (
            <Command.Item key={tab.key} value={`show signals ${tab.label}`} onSelect={run(() => onFilter(tab.key))}>
              {tab.key === 'all' ? 'All signals' : `${tab.label} only`}
            </Command.Item>
          ))}
        </Command.Group>

        <Command.Group heading="Go to">
          <Command.Item value="go to directives standing orders" onSelect={run(() => onNavigate('#/directives'))}>
            <Filter size={15} />
            Directives
          </Command.Item>
          <Command.Item value="go to debrief history root cause" onSelect={run(() => onNavigate('#/debrief'))}>
            <History size={15} />
            Debrief
          </Command.Item>
          <Command.Item value="go to projection predictions look ahead" onSelect={run(() => onNavigate('#/projection'))}>
            <Telescope size={15} />
            Projection
          </Command.Item>
          <Command.Item value="go to refits refit schedule" onSelect={run(() => onNavigate('#/refits'))}>
            <CalendarClock size={15} />
            Refits
          </Command.Item>
          <Command.Item value="go to breaches journey lifecycle" onSelect={run(() => onNavigate('#/breaches'))}>
            <Siren size={15} />
            Breaches
          </Command.Item>
          <Command.Item value="go to clearance officers permissions summon" onSelect={run(() => onNavigate('#/clearance'))}>
            <Users size={15} />
            Clearance
          </Command.Item>
        </Command.Group>

        <Command.Group heading="Preferences">
          <Command.Item value="theme appearance light dark mode" onSelect={run(onToggleTheme)}>
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            Switch to {theme === 'dark' ? 'light' : 'dark'} theme
          </Command.Item>
          <ShortcutsCommand run={run} />
          <HalloweenCommand run={run} />
          <Command.Item value="tour help guide tutorial onboarding" onSelect={run(onStartTour)}>
            <CircleHelp size={15} />
            Take the tour
          </Command.Item>
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
