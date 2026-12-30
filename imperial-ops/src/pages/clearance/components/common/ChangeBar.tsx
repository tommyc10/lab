/* The glass bar that floats over the pane while there's something to save: what the change
 * amounts to, in one sentence, then a way out and the one white button. It rises in, and once
 * there's nothing left to save it goes back the way it came, still saying what it said. */

import { useEffect, useRef, useState, type ReactNode } from 'react';

/** How long it takes to go; its exit in ClearancePage.css is the same length. */
const LEAVE_MS = 150;

interface Bar {
  /** The sentence: what saving would do, or what's still needed. */
  children: ReactNode;
  onCancel: () => void;
  submit: string;
  onSubmit: () => void;
  /** Whether it can be saved yet. */
  ready: boolean;
}

export function ChangeBar({ open, ...now }: Bar & { /** Whether there's anything to save. */ open: boolean }) {
  // What it last said, kept for its way out.
  const last = useRef<Bar>(now);
  if (open) last.current = now;
  const { children, onCancel, submit, onSubmit, ready } = last.current;

  const [here, setHere] = useState(open);
  if (open && !here) setHere(true);
  useEffect(() => {
    if (open) return;
    const gone = setTimeout(() => setHere(false), LEAVE_MS);
    return () => clearTimeout(gone);
  }, [open]);

  if (!here) return null;
  return (
    <div className="ac-bar" role="region" aria-label="Changes not saved yet" data-leaving={!open || undefined} inert={!open}>
      <span className="ac-bar-note" aria-live="polite">
        {children}
      </span>
      <button type="button" className="mn-btn mn-btn-ghost" onClick={onCancel}>
        Discard
      </button>
      <button type="button" className="mn-btn" data-variant="primary" onClick={onSubmit} disabled={!ready} title="⌘↵" aria-keyshortcuts="Meta+Enter">
        {submit}
      </button>
    </div>
  );
}
