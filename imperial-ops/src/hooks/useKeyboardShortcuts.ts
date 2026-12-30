/* One key listener for the whole page. It decides who gets each key press, in order:
 *   0. While the tour or the shortcuts sheet is showing, it has the keyboard.
 *   1. ⌘K always toggles the palette.
 *   2. While the palette is open, it handles its own keys.
 *   3. While a decision is open, only Esc (cancel) and ⌘↵ (submit) work.
 *      A page with something to save but no decision form (Clearance) passes onSubmit: ⌘↵ saves.
 *   4. A popup marked `data-own-keys` (the crew filter) handles its own keys.
 *   5. While typing in a field, keys are text; Esc, ↵ and ↓ leave the field.
 *   6. Keys held with ⌘, Ctrl or Alt are left for the browser.
 *   7. G, then a letter, goes to another page (lib/route.ts GO). The letter after G is
 *      never also the page's own key, so G R can't sanction a directive.
 *   8. ? opens the shortcuts sheet, on every page.
 *   9. Otherwise, the key is looked up in `keys`. */

import { useEffect, useRef } from 'react';
import { useShortcutsSheet } from '../components/Shortcuts/Shortcuts';
import { GO, navigate } from '../lib/route';

/** Run what a key does with movement off, so its result is simply there: [ ] and the chapter keys are
 *  pressed all day, and J held down would trail fading rows. Styles that should land at once read
 *  `:root[data-mn-key]`. It covers the two frames React takes to paint the change, then clears. */
function atOnce(run?: () => void) {
  const root = document.documentElement;
  root.dataset.mnKey = '';
  run?.();
  requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.mnKey));
}

/** How long G waits for its letter. */
const CHORD_MS = 1200;

interface Shortcuts {
  tourOpen: boolean;
  paletteOpen: boolean;
  onTogglePalette: () => void;
  /** Only pages with a decision form pass these three. */
  decisionOpen?: boolean;
  onCancelDecision?: () => void;
  onSubmitDecision?: () => void;
  /** ⌘↵ outside a decision form, from anywhere on the page, fields included. */
  onSubmit?: () => void;
  /** Single-key shortcuts, e.g. `{ j: next, k: previous }`. */
  keys: Record<string, () => void>;
}

export function useKeyboardShortcuts(shortcuts: Shortcuts) {
  // The listener is added once, so it reads the latest values from this ref
  // instead of the ones from the first render (a "stale closure").
  const live = useRef(shortcuts);
  live.current = shortcuts;

  useEffect(() => {
    // When G was pressed, waiting for the letter after it. Never, to begin with: 0 is when the page
    // opened, and would read as a G for its first moments.
    let gAt = -Infinity;
    const onKey = (e: KeyboardEvent) => {
      const s = live.current;
      if (s.tourOpen || useShortcutsSheet.getState().open) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        s.onTogglePalette();
        return;
      }
      if (s.paletteOpen) {
        if (e.key === 'Enter') atOnce();
        return;
      }
      if (s.decisionOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          s.onCancelDecision?.();
        } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          s.onSubmitDecision?.();
        }
        return;
      }
      if (s.onSubmit && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        atOnce(s.onSubmit);
        return;
      }
      const target = e.target as HTMLElement;
      if (target.closest('[data-own-keys]')) return;
      if (/^(INPUT|TEXTAREA)$/.test(target.tagName) || target.isContentEditable) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === 'ArrowDown') {
          e.preventDefault();
          target.blur();
        }
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (performance.now() - gAt < CHORD_MS) {
        gAt = -Infinity;
        const go = GO[e.key.toLowerCase()];
        if (go) {
          e.preventDefault();
          navigate(go.to);
          return;
        }
      }
      if (e.key === 'g' && !s.keys.g) {
        gAt = performance.now();
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        useShortcutsSheet.getState().setOpen(true);
        return;
      }
      const run = s.keys[e.key];
      if (run) {
        e.preventDefault();
        atOnce(run);
      }
    };
    // `true` = capture phase: the page hears the key before anything inside it.
    window.addEventListener('keydown', onKey, true);
    // Enter or Space on a button is a key too: it arrives as a click with no detail.
    const onClick = (e: MouseEvent) => e.isTrusted && e.detail === 0 && atOnce();
    window.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('click', onClick, true);
    };
  }, []);
}
