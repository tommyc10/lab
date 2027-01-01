/* The list column: every signal up to the playhead, newest first. Search, the outcome tabs,
 * and one row per signal. The dot on each row is drawn the way the chart draws that signal,
 * so the two read as one thing.
 *
 * While someone is in the list (the pointer over it, or scrolled down), it holds still: what
 * arrives waits behind "3 new" beside the heading, and comes in when they leave or press it.
 *
 * It's also the chart's table view: everything the picture shows is in here as text.
 *
 * While the signals are on their way, the tab counts and the rows are shapes (RowShape); the rest
 * is known, so it's real and works. */

import { useEffect, useRef, useState, type RefObject } from 'react';
import { Search, X } from 'lucide-react';
import { Word, spread } from '../../../../components/Skeleton';
import type { Directive } from '../../../directives/model/types';
import { FEED_TABS, OUTCOME_SHORT } from '../../model/labels';
import type { FeedFilter, StreamSignal } from '../../model/types';
import './SignalFeed.css';

/** How many rows to draw at a time. An hour is close to a thousand signals. */
const PAGE = 120;
/** How many row shapes to draw while they're on their way: more than any window is tall. */
const SHAPES = 40;
/** How long the list stays still after the pointer leaves it, so a tap has landed before rows move. */
const SETTLE = 400;
/** How wide each tab's count usually is: three figures, two for the few that reach an officer. */
const COUNT_WIDTH: Record<FeedFilter, number> = { all: 21.6, hailed: 14.4, folded: 21.6, hidden: 21.6 };

const clockFace = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** A row to come, in a real row's layout: the dot, the title, a line for the device and
 *  what became of it, the time. */
function RowShape({ i }: { i: number }) {
  return (
    <div className="al-row" aria-hidden>
      <span className="mn-skel" data-shape="pill" style={{ width: 7, height: 7 }} />
      <div className="al-row-main">
        <div className="al-row-title mn-truncate">
          <Word w={spread(i, 150, 250)} />
        </div>
        <div className="al-row-sub mn-truncate">
          <span>
            <Word w={spread(i + 5, 192, 240)} />
          </span>
        </div>
      </div>
      <time className="mn-mono mn-subtle">
        <Word w={57.6} />
      </time>
    </div>
  );
}

export function SignalFeed({
  hidden,
  loading,
  signals,
  counts,
  filter,
  onFilter,
  query,
  onQuery,
  directive,
  onClearDirective,
  selectedId,
  onSelect,
  picked,
  preview,
  live,
  searchRef,
}: {
  hidden: boolean;
  /** The signals haven't landed yet. */
  loading: boolean;
  /** What the search, tab and directive filter leave, newest first. */
  signals: StreamSignal[];
  /** How many the search found under each tab. */
  counts: Record<FeedFilter, number>;
  filter: FeedFilter;
  onFilter: (filter: FeedFilter) => void;
  query: string;
  onQuery: (query: string) => void;
  /** The directive the feed is narrowed to (picked from "Directives at work"). */
  directive: Directive | null;
  onClearDirective: () => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** The reader picked the selected signal, rather than the page following the latest. */
  picked: boolean;
  preview: boolean;
  live: boolean;
  searchRef: RefObject<HTMLInputElement | null>;
}) {
  const [limit, setLimit] = useState(PAGE);
  const rowsRef = useRef<HTMLDivElement>(null);
  // Rows that arrive after the feed is on screen fade in; the ones that land with it don't.
  const settled = useRef(false);
  useEffect(() => {
    settled.current = !loading;
  }, [loading]);

  // The newest row when the list was asked to hold still, or null when it keeps up with the stream.
  const [heldAt, setHeldAt] = useState<string | null>(null);
  const over = useRef(false);
  const settle = useRef<number>(undefined);
  const newest = signals[0]?.id ?? null;
  const fresh = heldAt ? Math.max(0, signals.findIndex((a) => a.id === heldAt)) : 0;
  const rows = fresh ? signals.slice(fresh) : signals;
  const hold = () => {
    clearTimeout(settle.current);
    setHeldAt((at) => at ?? newest);
  };
  /** Keep up again, unless someone is still in the list. */
  const release = () => {
    clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      if (!over.current && !rowsRef.current?.scrollTop) setHeldAt(null);
    }, SETTLE);
  };
  const catchUp = () => {
    setHeldAt(null);
    rowsRef.current?.scrollTo({ top: 0 });
  };
  useEffect(() => () => clearTimeout(settle.current), []);
  // Someone may already be in the list when its rows land.
  useEffect(() => {
    if (over.current || rowsRef.current?.scrollTop) hold();
  }, [newest]);

  // A different question starts from the top again.
  useEffect(() => {
    setLimit(PAGE);
    setHeldAt(null);
    rowsRef.current?.scrollTo({ top: 0 });
  }, [filter, query, directive]);

  // Keep the selected row in sight (it may have been picked on the chart).
  const selectedIndex = rows.findIndex((a) => a.id === selectedId);
  // Picked from the chart or the keys, and it's one of the new ones: they come in.
  useEffect(() => {
    if (picked && fresh && selectedIndex < 0) setHeldAt(null);
  }, [picked, selectedId]);
  useEffect(() => {
    if (selectedIndex >= limit) setLimit(Math.ceil((selectedIndex + 1) / PAGE) * PAGE);
    else rowsRef.current?.querySelector('[data-selected]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedId, selectedIndex >= limit]);

  return (
    <aside className="mn-list" inert={hidden} data-tour="al-feed">
      <header className="al-list-head">
        <div className="al-list-title">
          <h1>Signals</h1>
          {fresh > 0 ? (
            <button className="mn-link al-fresh" onClick={catchUp}>
              {fresh} new
            </button>
          ) : (
            !live && <span className="mn-subtle mn-truncate">up to the playhead</span>
          )}
        </div>
        <label className="mn-search">
          <Search size={14} />
          <input ref={searchRef} value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search signals, devices, directives" />
        </label>
        <div className="mn-tabs" role="tablist" aria-label="What became of the signal">
          {FEED_TABS.map((tab) => (
            <button
              key={tab.key}
              role="tab"
              aria-selected={filter === tab.key}
              className="mn-tab"
              data-active={filter === tab.key || undefined}
              onClick={() => onFilter(tab.key)}
            >
              {tab.label} <span>{loading ? <Word w={COUNT_WIDTH[tab.key]} /> : counts[tab.key]}</span>
            </button>
          ))}
        </div>
        {directive && (
          <div className="al-list-scope">
            <span className="mn-truncate">
              Fits <span className="mn-mono">{directive.id}</span> · {directive.name}
            </span>
            <button className="mn-icon-btn" onClick={onClearDirective} aria-label="Show every directive's signals" title="Clear">
              <X size={14} />
            </button>
          </div>
        )}
      </header>

      <div
        className="al-rows"
        ref={rowsRef}
        role="listbox"
        aria-label="Signals"
        aria-busy={loading}
        onPointerEnter={() => {
          over.current = true;
          hold();
        }}
        onPointerLeave={() => {
          over.current = false;
          release();
        }}
        onScroll={(e) => (e.currentTarget.scrollTop ? hold() : release())}
      >
        {loading && Array.from({ length: SHAPES }, (_, i) => <RowShape key={i} i={i} />)}
        {rows.slice(0, limit).map((signal) => {
          const sinking = preview && signal.wouldHide;
          return (
            <div
              key={signal.id}
              role="option"
              aria-selected={signal.id === selectedId}
              className="al-row"
              data-selected={signal.id === selectedId || undefined}
              data-outcome={signal.outcome}
              data-new={settled.current || undefined}
              onClick={() => onSelect(signal.id)}
            >
              <i data-kind={sinking ? (signal.outcome === 'hailed' ? 'ring-hailed' : 'ring') : signal.outcome} aria-hidden />
              <div className="al-row-main">
                <div className="al-row-title mn-truncate">{signal.title}</div>
                <div className="al-row-sub mn-truncate">
                  <span className="mn-mono">{signal.device}</span>
                  <span>{sinking ? 'Would be hidden' : OUTCOME_SHORT[signal.outcome]}</span>
                </div>
              </div>
              <time className="mn-mono mn-subtle">{clockFace(signal.at)}</time>
            </div>
          );
        })}
        {rows.length > limit && (
          <button className="al-more" onClick={() => setLimit(limit + PAGE)}>
            Show older <span className="mn-subtle">{rows.length - limit} more</span>
          </button>
        )}
        {!loading && !signals.length && <div className="mn-empty">No signals match</div>}
      </div>
    </aside>
  );
}
