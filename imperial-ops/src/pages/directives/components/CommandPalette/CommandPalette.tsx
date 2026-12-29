/* The ⌘K command menu: jump to any directive, or run any command, without the mouse.
 * (Its look is shared with the other pages' menus: see styles/palette.css.)
 * cmdk handles the search and arrow-key selection. Each item's `value` is what the
 * search matches against, which is why "DIR-0419" finds a directive by its id. */

import { Command } from 'cmdk';
import { Bell, CalendarClock, CircleHelp, Clock, Flag, History, Moon, Search, Siren, Sun, Telescope, Users } from 'lucide-react';
import { HalloweenCommand } from '../../../../components/Halloween/HalloweenCommand';
import { ShortcutsCommand } from '../../../../components/Shortcuts/ShortcutsCommand';
import { CREWS } from '../../data/mockData';
import type { Theme } from '../../../../hooks/useTheme';
import { SORT_KEYS, SORT_LABEL, STATUS_TABS, type SortKey, type StatusFilter } from '../../model/browse';
import { ACTION_KEY, actionLabel, dotStatus } from '../../model/labels';
import { actionsFor } from '../../model/policy';
import type { Directive, DirectiveAction } from '../../model/types';

export function CommandPalette({
  open,
  onOpenChange,
  directives,
  selected,
  onSelect,
  onStatus,
  onCrew,
  onSort,
  onAction,
  onFlag,
  onRemoveFlag,
  onQuery,
  onViewBreaches,
  onNavigate,
  theme,
  onToggleTheme,
  onStartTour,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  directives: Directive[];
  selected: Directive | null;
  onSelect: (id: string) => void;
  onStatus: (status: StatusFilter) => void;
  onCrew: (crewId: string) => void;
  onSort: (key: SortKey) => void;
  onAction: (action: DirectiveAction) => void;
  /** Write or change the selected directive's not-chatter note, or take it off. */
  onFlag: () => void;
  onRemoveFlag: () => void;
  /** Search the directives for these words, on every tab. */
  onQuery: (query: string) => void;
  onViewBreaches: () => void;
  /** Go to another page, e.g. '#/debrief'. */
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
        <Command.Input placeholder="Search directives or run a command…" />
      </div>
      <Command.List className="mn-palette-list">
        <Command.Empty className="mn-palette-empty">No results</Command.Empty>

        {/* The selected directive comes first, so ⌘K then ↵ is the fastest way to act. */}
        {selected && (
          <Command.Group heading={selected.id}>
            {actionsFor(selected).map((action) => (
              <Command.Item key={action} value={`${action} ${actionLabel(selected, action)} ${selected.id}`} onSelect={run(() => onAction(action))}>
                {actionLabel(selected, action)}
                {action !== 'rescind' || selected.status === 'active' ? ' directive' : ''}
                <kbd>{ACTION_KEY[action]}</kbd>
              </Command.Item>
            ))}
            <Command.Item value={`${selected.flag ? 'change the not-chatter note' : 'mark not chatter'} flag ${selected.id}`} onSelect={run(onFlag)}>
              <Flag size={15} />
              {selected.flag ? 'Change the not-chatter note' : 'Mark not chatter'}
              <kbd>F</kbd>
            </Command.Item>
            {selected.flag && (
              <Command.Item value={`remove the not-chatter note flag ${selected.id}`} onSelect={run(onRemoveFlag)}>
                <Flag size={15} />
                Remove the not-chatter note
              </Command.Item>
            )}
            <Command.Item value={`breaches ${selected.id}`} onSelect={run(onViewBreaches)}>
              View all {selected.breachCount} breaches
            </Command.Item>
          </Command.Group>
        )}

        {/* None while they're on their way, and no heading over nothing. */}
        {directives.length > 0 && (
          <Command.Group heading="Directives">
            {directives.map((directive) => (
              <Command.Item key={directive.id} value={`${directive.id} ${directive.name}`} onSelect={run(() => onSelect(directive.id))}>
                <span className="mn-dot" data-status={dotStatus(directive)} />
                <span className="mn-truncate">{directive.name}</span>
                <span className="mn-palette-meta mn-mono">{directive.id}</span>
              </Command.Item>
            ))}
          </Command.Group>
        )}

        <Command.Group heading="Filter">
          {STATUS_TABS.map((tab) => (
            <Command.Item key={tab.key} value={`show ${tab.label}`} onSelect={run(() => onStatus(tab.key))}>
              Show {tab.label.toLowerCase()} {tab.key === 'unseen' ? 'suggestions' : 'directives'}
            </Command.Item>
          ))}
          {/* Not tabs: searches, so the words in the search box say what the list is showing. */}
          <Command.Item value="show scheduled directives on a window timed" onSelect={run(() => onQuery('scheduled'))}>
            <Clock size={15} />
            Show scheduled directives
          </Command.Item>
          <Command.Item value="show directives marked not chatter flagged note" onSelect={run(() => onQuery('not chatter'))}>
            <Flag size={15} />
            Show directives marked not chatter
          </Command.Item>
        </Command.Group>

        <Command.Group heading="Crew">
          <Command.Item value="crew all" onSelect={run(() => onCrew('all'))}>
            All crews
          </Command.Item>
          {(directives.length > 0 ? CREWS : []).map((crew) => (
            <Command.Item key={crew.id} value={`crew ${crew.name} ${crew.unit}`} onSelect={run(() => onCrew(crew.id))}>
              {crew.name}
              <span className="mn-palette-meta">{crew.unit}</span>
            </Command.Item>
          ))}
        </Command.Group>

        <Command.Group heading="Go to">
          <Command.Item value="go to debrief history root cause" onSelect={run(() => onNavigate('#/debrief'))}>
            <History size={15} />
            Debrief
          </Command.Item>
          <Command.Item value="go to projection predictions look ahead" onSelect={run(() => onNavigate('#/projection'))}>
            <Telescope size={15} />
            Projection
          </Command.Item>
          <Command.Item value="go to signals stream" onSelect={run(() => onNavigate('#/signals'))}>
            <Bell size={15} />
            Signals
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

        <Command.Group heading="Sort">
          {SORT_KEYS.map((key) => (
            <Command.Item key={key} value={`sort ${SORT_LABEL[key]}`} onSelect={run(() => onSort(key))}>
              Sort by {SORT_LABEL[key].toLowerCase()}
            </Command.Item>
          ))}
        </Command.Group>
      </Command.List>
    </Command.Dialog>
  );
}
