/* The two buttons that tuck away the sidebar ( [ ) and the list column ( ] ), so the
 * detail pane gets the room. They sit at the start of the detail pane's header row. */

import { useLayoutEffect, useRef, type RefObject } from 'react';
import { List, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

export function PaneToggles({
  hideSide,
  hideList,
  onToggleSide,
  onToggleList,
  listLabel = 'Directive list',
  passFocus,
}: {
  hideSide: boolean;
  hideList: boolean;
  onToggleSide: () => void;
  onToggleList: () => void;
  /** What the list column holds on this page, for the button's label. */
  listLabel?: string;
  /** For a page that draws these afresh when its pane changes what it is (a skeleton to a directive):
   *  which button had the focus as the old ones went, for the new ones to pick up. The page's own, so
   *  focus never follows anyone to another page. */
  passFocus?: RefObject<number>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!passFocus) return;
    const buttons = [...ref.current!.children] as HTMLElement[];
    buttons[passFocus.current]?.focus({ preventScroll: true });
    return () => {
      passFocus.current = buttons.indexOf(document.activeElement as HTMLElement);
      // Only to buttons drawn in the same update.
      queueMicrotask(() => (passFocus.current = -1));
    };
  }, [passFocus]);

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
