/* The two buttons that tuck away the sidebar ( [ ) and the list column ( ] ), so the
 * detail pane gets the room. They sit at the start of the detail pane's header row, so they're
 * drawn afresh when the pane changes what it is (a skeleton to a directive): the one with the
 * keyboard's focus passes it on. */

import { useLayoutEffect, useRef } from 'react';
import { List, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

/** Which button had the focus as these went, until the ones taking their place pick it up. */
let passing = -1;

export function PaneToggles({
  hideSide,
  hideList,
  onToggleSide,
  onToggleList,
  listLabel = 'Directive list',
}: {
  hideSide: boolean;
  hideList: boolean;
  onToggleSide: () => void;
  onToggleList: () => void;
  /** What the list column holds on this page, for the button's label. */
  listLabel?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const buttons = [...ref.current!.children] as HTMLElement[];
    buttons[passing]?.focus({ preventScroll: true });
    passing = -1;
    return () => {
      passing = buttons.indexOf(document.activeElement as HTMLElement);
      // Only to buttons drawn in the same update.
      queueMicrotask(() => (passing = -1));
    };
  }, []);

  return (
    <div className="mn-pane-toggles" ref={ref}>
      <button
        className="mn-icon-btn"
        onClick={onToggleSide}
        aria-pressed={!hideSide}
        aria-label="Sidebar"
        title={`${hideSide ? 'Show' : 'Hide'} sidebar  [`}
      >
        {hideSide ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
      </button>
      <button
        className="mn-icon-btn"
        onClick={onToggleList}
        aria-pressed={!hideList}
        aria-label={listLabel}
        title={`${hideList ? 'Show' : 'Hide'} ${listLabel.toLowerCase()}  ]`}
      >
        <List size={15} />
      </button>
    </div>
  );
}
