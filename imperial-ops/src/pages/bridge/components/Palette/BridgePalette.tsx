/* The ⌘K command menu on the bridge: the way to every other page, without the mouse.
 * cmdk handles the search and arrow keys; the look is shared with the other pages' menus
 * (styles/palette.css). */

import { Command } from 'cmdk';
import { Bell, CalendarClock, Filter, History, Moon, Search, Siren, Sun, Telescope, Users } from 'lucide-react';
import { HalloweenCommand } from '../../../../components/Halloween/HalloweenCommand';
import { ShortcutsCommand } from '../../../../components/Shortcuts/ShortcutsCommand';
import type { Theme } from '../../../../hooks/useTheme';

export function BridgePalette({
  open,
  onOpenChange,
  onNavigate,
  theme,
  onToggleTheme,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Go to another page, e.g. '#/directives'. */
  onNavigate: (to: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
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
        <Command.Input placeholder="Go somewhere or run a command…" />
      </div>
      <Command.List className="mn-palette-list">
        <Command.Empty className="mn-palette-empty">No results</Command.Empty>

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
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
