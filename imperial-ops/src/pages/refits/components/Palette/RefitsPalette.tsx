/* The ⌘K command menu on this page: jump to a refit, or go to another page, without the
 * mouse. cmdk handles the search and arrow keys; the look
 * is shared with the other pages' menus (styles/palette.css). */

import { Command } from 'cmdk';
import { Bell, CalendarClock, CircleHelp, Database, Filter, History, Moon, Search, Siren, Sun, Telescope, Users } from 'lucide-react';
import { HalloweenCommand } from '../../../../components/Halloween/HalloweenCommand';
import { ShortcutsCommand } from '../../../../components/Shortcuts/ShortcutsCommand';
import type { Theme } from '../../../../hooks/useTheme';
import type { Refit } from '../../model/types';
import { timing } from '../../model/refits';

export function RefitsPalette({
  open,
  onOpenChange,
  refits,
  now,
  onSelect,
  onNavigate,
  theme,
  onToggleTheme,
  onStartTour,
  busy,
  onToggleSample,
  planFor,
  onPlan,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Every refit, in list order; none until they land. */
  refits: Refit[];
  now: number;
  onSelect: (key: string) => void;
  /** Go to another page, e.g. '#/directives'. */
  onNavigate: (to: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
  onStartTour: () => void;
  /** Prototype only: which of the two made-up estates is showing, and how to show the other. */
  busy: boolean;
  onToggleSample: () => void;
  /** The picked refit, when a refit plan can be started or changed for it. */
  planFor?: Refit | null;
  onPlan?: () => void;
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
        <Command.Input placeholder="Find a refit or run a command…" />
      </div>
      <Command.List className="mn-palette-list">
        <Command.Empty className="mn-palette-empty">No results</Command.Empty>

        {planFor && onPlan && (
          <Command.Group heading="This refit">
            <Command.Item value={`plan refit soften silence ${planFor.id}`} onSelect={run(onPlan)}>
              <CalendarClock size={15} />
              <span className="mn-truncate">Plan refit for {planFor.id}</span>
              <kbd>M</kbd>
            </Command.Item>
          </Command.Group>
        )}

        {refits.length > 0 && (
          <Command.Group heading="Refit">
            {refits.map((w) => (
              <Command.Item key={w.key} value={`refit ${w.id} ${w.name} ${w.key}`} onSelect={run(() => onSelect(w.key))}>
                <span className="mn-truncate">{w.name}</span>
                <span className="mn-palette-meta">{timing(w, now)}</span>
              </Command.Item>
            ))}
          </Command.Group>
        )}

        <Command.Group heading="Go to">
          <Command.Item value="go to signals stream" onSelect={run(() => onNavigate('#/signals'))}>
            <Bell size={15} />
            Signals
          </Command.Item>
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
          <Command.Item value="sample data busy tidy prototype" onSelect={run(onToggleSample)}>
            <Database size={15} />
            Show the {busy ? 'tidy' : 'busy'} sample data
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
