/* The dispatches behind the figures, newest first, each with what caused it and what fixed it.
 * The search narrows by any word: an id, a device, a cause, a fix. Rows are added as the list
 * scrolls, so a year of dispatches doesn't all render at once. */

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Search } from 'lucide-react';
import { num } from '../../../../lib/format';
import { systemName } from '../../data/mockData';
import { CAUSE_LABEL, dayMonth, span } from '../../model/labels';
import type { Dispatch } from '../../model/types';
import './DispatchList.css';

const PAGE = 60;
const OUTCOME_WORD = { breach: 'Breach', worked: 'Worked', cancelled: 'Cancelled' } as const;

export function DispatchList({
  dispatches,
  query,
  onQuery,
  searchRef,
}: {
  dispatches: Dispatch[];
  query: string;
  onQuery: (q: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
}) {
  const [shown, setShown] = useState(PAGE);
  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const found = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return dispatches;
    return dispatches.filter((t) => {
      const hay = `${t.id} ${t.title} ${t.device} ${systemName(t.systemId)} ${CAUSE_LABEL[t.cause]} ${t.fix} ${OUTCOME_WORD[t.outcome]}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [dispatches, query]);

  // A new search or scope starts again from the top.
  useEffect(() => {
    setShown(PAGE);
    scrollRef.current?.scrollTo({ top: 0 });
  }, [found]);

  useEffect(() => {
    const end = endRef.current;
    if (!end) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setShown((n) => n + PAGE), {
      root: scrollRef.current,
      rootMargin: '200px',
    });
    observer.observe(end);
    return () => observer.disconnect();
  }, [found]);

  return (
    <div className="ol-tkts">
      <label className="mn-search ol-tkts-search">
        <Search size={14} />
        <input ref={searchRef} value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search dispatches, devices, causes, fixes…" aria-label="Search dispatches" />
        <kbd>/</kbd>
      </label>
      <div className="ol-tkts-scroll" ref={scrollRef}>
        {found.length === 0 ? (
          <p className="ol-empty">No dispatches match “{query}”. Try a device, a cause or a dispatch id.</p>
        ) : (
          found.slice(0, shown).map((t) => (
            <div className="ol-tkt" key={t.id}>
              <i className="ol-tkt-dot" data-outcome={t.outcome} aria-hidden />
              <div className="ol-tkt-main">
                <div className="ol-tkt-title">
                  <span className="mn-truncate">{t.title}</span>
                  {t.repeat && <span className="ol-chip">Repeat</span>}
                </div>
                <div className="ol-tkt-meta mn-truncate">
                  <span className="mn-mono">{t.id}</span> · {systemName(t.systemId)} · {dayMonth(t.openedAt)} · <b>{CAUSE_LABEL[t.cause]}</b> → {t.fix}
                </div>
              </div>
              <div className="ol-tkt-side">
                <b>{span(t.resolveMins)}</b>
                <span data-outcome={t.outcome}>{OUTCOME_WORD[t.outcome]}</span>
              </div>
            </div>
          ))
        )}
        <div ref={endRef} className="ol-tkts-end">
          {found.length > 0 && shown >= found.length && `All ${num(found.length)} shown`}
        </div>
      </div>
    </div>
  );
}
