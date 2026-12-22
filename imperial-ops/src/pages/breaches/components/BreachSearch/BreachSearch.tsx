/* The list column: find a breach. It starts with the latest few, and the search finds
 * any other by its number, its title, the device it was raised on, the directive it fits or the crew
 * it belongs to. It never holds every breach, so it never counts them: the line under the
 * search says exactly what the rows are ("The 12 latest", "132 match, showing 50").
 * Each row's mark is drawn the way the journey draws that ending, so the list and the page
 * beside it read as one thing.
 *
 * While rows are on their way it sheens (see mn-skel in styles/ui.css): on first load, a
 * shape for each of the latest few, laid out by a real row's own elements so each row lands where its
 * shape was; during a search, the rows already there stay (J and K still step through them),
 * sit back and take the same light. */

import { useEffect, useRef, useState, type RefObject } from 'react';
import { Search } from 'lucide-react';
import { Word, spread } from '../../../../components/Skeleton';
import { num, shortDate } from '../../../../lib/format';
import { END_SHORT } from '../../model/lifecycle';
import type { Lifecycle } from '../../model/types';
import './BreachSearch.css';

/** How many rows to draw at a time. */
const PAGE = 50;
/** Shapes for rows to come when there are no rows to keep (a search after one that found nothing). */
const FEWEST = 4;

/** A row to come: a real row's own elements, with a shape for each word, so it's exactly as tall. */
function RowShape({ i }: { i: number }) {
  return (
    <div className="ic-row ic-row-shape" aria-hidden>
      <span className="mn-skel" data-shape="pill" style={{ width: 7, height: 7 }} />
      <div className="ic-row-main">
        <div className="ic-row-title mn-truncate">
          <Word w={`${spread(i, 52, 88)}%`} />
        </div>
        <div className="ic-row-sub mn-truncate">
          <span className="mn-mono">
            <Word w={64.8} />
          </span>
          <span className="ic-row-end">
            <Word w={spread(i + 5, 34, 56)} />
          </span>
        </div>
      </div>
      {/* As wide as a date ("28 Sept"), which sets the width of the column beside it. */}
      <time className="mn-subtle">
        <Word w={43.4} />
      </time>
    </div>
  );
}

export function BreachSearch({
  hidden,
  loading,
  lives,
  asked,
  searching,
  query,
  onQuery,
  selectedId,
  onSelect,
  searchRef,
}: {
  hidden: boolean;
  /** The latest few are on their way (the page has just opened): there are no rows yet. */
  loading?: { count: number } | null;
  /** The latest few, or what the search found, newest first. */
  lives: Lifecycle[];
  /** The search those rows answer. Empty for the latest few. */
  asked: string;
  /** A newer search is on its way. */
  searching: boolean;
  query: string;
  onQuery: (query: string) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
}) {
  const [limit, setLimit] = useState(PAGE);
  const rowsRef = useRef<HTMLDivElement>(null);

  // A different question starts from the top again.
  useEffect(() => {
    setLimit(PAGE);
    rowsRef.current?.scrollTo({ top: 0 });
  }, [asked]);

  // Keep the selected row in sight.
  const index = lives.findIndex((l) => l.breach.id === selectedId);
  useEffect(() => {
    if (index >= limit) setLimit(Math.ceil((index + 1) / PAGE) * PAGE);
    else rowsRef.current?.querySelector('[data-selected]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedId, index >= limit]);

  const shown = Math.min(limit, lives.length);
  // What the rows are, in words. Never a total of everything: only of what was asked for.
  const says = loading
    ? `Fetching the ${loading.count} latest…`
    : searching
    ? `Searching for “${query.trim()}”…`
    : !asked
      ? `The ${lives.length} latest. Search to find any other.`
      : !lives.length
        ? 'No breach matches.'
        : lives.length > shown
          ? `${num(lives.length)} match, showing ${shown}.`
          : `${num(lives.length)} ${lives.length === 1 ? 'matches' : 'match'}.`;

  return (
    <aside className="mn-list" inert={hidden} data-tour="ic-search">
      <header className="ic-list-head">
        <div className="ic-list-title">
          <h1>Breaches</h1>
          <span className="mn-subtle">find one</span>
        </div>
        <label className="mn-search">
          <Search size={14} />
          <input ref={searchRef} value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Find a breach, device or directive" autoFocus />
          <kbd>/</kbd>
        </label>
        <p className="ic-list-says mn-truncate" aria-live="polite">
          {says}
        </p>
      </header>

      <div className="ic-rows" ref={rowsRef} role="listbox" aria-label="Breaches" aria-busy={Boolean(loading) || searching}>
        {(loading || (searching && !lives.length)) &&
          Array.from({ length: loading ? loading.count : FEWEST }, (_, i) => <RowShape key={i} i={i} />)}
        {lives.slice(0, limit).map((life) => (
          <div
            key={life.breach.id}
            role="option"
            aria-selected={life.breach.id === selectedId}
            className="ic-row"
            data-selected={life.breach.id === selectedId || undefined}
            data-end={life.end}
            data-real={life.real || undefined}
            data-sheen-stale={searching || undefined}
            onClick={() => onSelect(life.breach.id)}
          >
            <i aria-hidden />
            <div className="ic-row-main">
              <div className="ic-row-title mn-truncate">{life.breach.title}</div>
              <div className="ic-row-sub mn-truncate">
                <span className="mn-mono">{life.breach.id}</span>
                <span className="ic-row-end">{END_SHORT[life.end]}</span>
              </div>
            </div>
            <time className="mn-subtle">{shortDate(life.breach.openedAt)}</time>
          </div>
        ))}
        {lives.length > limit && (
          <button className="ic-more" onClick={() => setLimit(limit + PAGE)}>
            Show more <span className="mn-subtle">{num(lives.length - limit)} left</span>
          </button>
        )}
        {!lives.length && !searching && !loading && <div className="mn-empty">Nothing fits “{asked}”. Try its number, its device or fewer words.</div>}
      </div>

      <footer className="ic-list-foot">
        <span>
          <kbd>J</kbd> <kbd>K</kbd> Navigate
        </span>
        <span>
          <kbd>/</kbd> Search
        </span>
        <span>
          <kbd>⌘K</kbd> Commands
        </span>
      </footer>
    </aside>
  );
}
