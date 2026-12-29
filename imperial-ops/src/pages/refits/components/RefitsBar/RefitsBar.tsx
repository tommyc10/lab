/* The bar that stays at the top of the detail pane: the pane toggles and the time it is now. */

import type { ReactNode } from 'react';
import { dayLabel, hourLabel } from '../../model/refits';
import './RefitsBar.css';

export function RefitsBar({
  toolbar,
  now,
}: {
  /** Buttons at the start of the bar (the sidebar and list toggles). */
  toolbar?: ReactNode;
  now: number;
}) {
  return (
    <div className="cw-top">
      {toolbar}
      <div className="cw-clock">
        {dayLabel(now)} <span className="mn-mono">{hourLabel(now)}</span>
      </div>
    </div>
  );
}
