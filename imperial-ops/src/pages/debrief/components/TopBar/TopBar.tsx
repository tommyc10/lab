/* The bar across the top of the projections: the page's name, and its scope: the system, how far
 * back it learns from, and how far ahead it looks. */

import { Menu } from '@base-ui/react/menu';
import { Check, ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { SYSTEMS, systemName } from '../../data/mockData';
import { HORIZONS, LOOKBACKS } from '../../model/labels';
import type { Horizon, Lookback } from '../../model/types';
import '../../../directives/components/DirectiveList/SortMenu.css';
import './TopBar.css';

function Segmented<T extends number>({ label, options, value, onChange, unit }: { label: string; options: T[]; value: T; onChange: (v: T) => void; unit: string }) {
  return (
    <div className="ol-seg" role="radiogroup" aria-label={label}>
      <span className="ol-seg-label">{label}</span>
      <div className="mn-tabs ol-seg-track">
        {options.map((option) => (
          <button
            key={option}
            role="radio"
            aria-checked={value === option}
            className="mn-tab"
            data-active={value === option || undefined}
            onClick={() => onChange(option)}
          >
            {option}
            {unit}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TopBar({
  systemId,
  onSystem,
  weeks,
  onWeeks,
  horizon,
  onHorizon,
  hideSide,
  onToggleSide,
}: {
  systemId: string;
  onSystem: (id: string) => void;
  weeks: Lookback;
  onWeeks: (weeks: Lookback) => void;
  horizon: Horizon;
  onHorizon: (horizon: Horizon) => void;
  hideSide: boolean;
  onToggleSide: () => void;
}) {
  return (
    <header className="ol-bar">
      <button
        className="mn-icon-btn"
        onClick={onToggleSide}
        aria-pressed={!hideSide}
        aria-label="Sidebar"
        title={`${hideSide ? 'Show' : 'Hide'} sidebar  [`}
      >
        {hideSide ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
      </button>

      <h1 className="ol-title">
        Projections
      </h1>

      <Menu.Root>
        <Menu.Trigger className="mn-btn ol-system" aria-label={`System: ${systemName(systemId)}`}>
          <span className="mn-truncate">{systemName(systemId)}</span>
          <ChevronDown size={14} />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={6} align="start">
            <Menu.Popup className="mn-menu">
              <div className="mn-menu-label">System</div>
              <Menu.RadioGroup value={systemId} onValueChange={(v) => onSystem(v as string)}>
                {[{ id: 'all', name: 'All systems' }, ...SYSTEMS].map((s) => (
                  <Menu.RadioItem key={s.id} value={s.id} className="mn-menu-item" closeOnClick>
                    <Menu.RadioItemIndicator className="mn-menu-ind">
                      <Check size={13} />
                    </Menu.RadioItemIndicator>
                    <span>{s.name}</span>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <Segmented label="History" options={LOOKBACKS} value={weeks} onChange={onWeeks} unit="w" />
      <Segmented label="Ahead" options={HORIZONS} value={horizon} onChange={onHorizon} unit="w" />
    </header>
  );
}
