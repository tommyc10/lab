/* The ⌘K command menu on the debrief and projection pages: go to the other one, scope to a
 * system, a lookback or (on the projection) a horizon, narrow the debrief to a root cause, or
 * go elsewhere. cmdk handles the search and arrow keys; the look is shared (styles/palette.css).
 * It opens with no animation: it's used all day. */

import type { ReactNode } from 'react';
import { Command } from 'cmdk';
import { Bell, CalendarClock, Filter, History, Moon, Search, Siren, Sun, Telescope, Users } from 'lucide-react';
import { HalloweenCommand } from '../../../../components/Halloween/HalloweenCommand';
import { ShortcutsCommand } from '../../../../components/Shortcuts/ShortcutsCommand';
import type { Theme } from '../../../../hooks/useTheme';
import { SYSTEMS } from '../../data/mockData';
import { CAUSES, CAUSE_LABEL, HORIZONS, LOOKBACKS } from '../../model/labels';
import type { CauseKey, Horizon, Lookback } from '../../model/types';

export function AnalysisPalette({
  open,
  onOpenChange,
  page,
  onSystem,
  onWeeks,
  onHorizon,
  onCause,
  onNavigate,
  theme,
  onToggleTheme,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  page: 'debrief' | 'projection';
  onSystem: (id: string) => void;
  onWeeks: (weeks: Lookback) => void;
  /** The projection's horizon; the debrief leaves it out. */
  onHorizon?: (horizon: Horizon) => void;
  /** The debrief's root cause filter; the projection leaves it out. */
  onCause?: (cause: CauseKey) => void;
  onNavigate: (to: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
  /** A page's own groups, after the scope. Given `run`, so an item can close the palette. */
  children?: (run: (fn: () => void) => () => void) => ReactNode;
}) {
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
        <Command.Input placeholder={onCause ? 'Find a system, a cause or a command…' : 'Find a system or a command…'} />
      </div>
      <Command.List className="mn-palette-list">
        <Command.Empty className="mn-palette-empty">No results</Command.Empty>

        <Command.Group heading="System">
          <Command.Item value="system all systems" onSelect={run(() => onSystem('all'))}>
            All systems
          </Command.Item>
          {SYSTEMS.map((s) => (
            <Command.Item key={s.id} value={`system ${s.name} ${s.unit}`} onSelect={run(() => onSystem(s.id))}>
              <span className="mn-truncate">{s.name}</span>
              <span className="mn-palette-meta">{s.unit}</span>
            </Command.Item>
          ))}
        </Command.Group>

        {onCause && (
          <Command.Group heading="Root cause">
            {CAUSES.map((key) => (
              <Command.Item key={key} value={`cause root ${CAUSE_LABEL[key]}`} onSelect={run(() => onCause(key))}>
                {CAUSE_LABEL[key]}
              </Command.Item>
            ))}
          </Command.Group>
        )}

        <Command.Group heading="Scope">
          {LOOKBACKS.map((w) => (
            <Command.Item key={w} value={`history lookback last ${w} weeks`} onSelect={run(() => onWeeks(w))}>
              Look back {w} weeks
            </Command.Item>
          ))}
          {onHorizon &&
            HORIZONS.map((h) => (
              <Command.Item key={h} value={`horizon projection ahead next ${h} weeks`} onSelect={run(() => onHorizon(h))}>
                Projection {h} weeks ahead
              </Command.Item>
            ))}
        </Command.Group>

        {children?.(run)}

        <Command.Group heading="Go to">
          {page === 'debrief' ? (
            <Command.Item value="go to projection predictions look ahead" onSelect={run(() => onNavigate('#/projection'))}>
              <Telescope size={15} />
              Projection
            </Command.Item>
          ) : (
            <Command.Item value="go to debrief history root cause look back" onSelect={run(() => onNavigate('#/debrief'))}>
              <History size={15} />
              Debrief
            </Command.Item>
          )}
          <Command.Item value="go to breaches" onSelect={run(() => onNavigate('#/breaches'))}>
            <Siren size={15} />
            Breaches
          </Command.Item>
          <Command.Item value="go to signals stream" onSelect={run(() => onNavigate('#/signals'))}>
            <Bell size={15} />
            Signals
          </Command.Item>
          <Command.Item value="go to directives" onSelect={run(() => onNavigate('#/directives'))}>
            <Filter size={15} />
            Directives
          </Command.Item>
          <Command.Item value="go to refits" onSelect={run(() => onNavigate('#/refits'))}>
            <CalendarClock size={15} />
            Refits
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
