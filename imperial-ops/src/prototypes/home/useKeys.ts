import { useEffect, useRef } from 'react';

/** Single-key shortcuts for one version. Keys typed into a field stay text. */
export function useKeys(keys: Record<string, () => void>) {
  const live = useRef(keys);
  live.current = keys;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA)$/.test(el.tagName)) {
        if (e.key === 'Escape') el.blur();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // A focused button or link keeps its own Enter.
      if (e.key === 'Enter' && el.closest('button, a')) return;
      const run = live.current[e.key];
      if (!run) return;
      e.preventDefault();
      run();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
}
