/* Every breach a directive matched: search, resolution filters, and the list a page at a time.
 * Used full-height in the breaches panel, and inline when the detail pane is extra wide.
 * The list keeps one size whatever page it's on: the pager swaps the rows, it never adds to them.
 * Give it a `key` of the directive's id, so switching directives starts with a fresh search. */

import { useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Search } from 'lucide-react';
import { Word } from '../../../../components/Skeleton';
import { fetchPage } from '../../data/breachPages';
import { allBreaches } from '../../data/mockData';
import { usePageTurn } from '../../hooks/usePageTurn';
import { RESOLUTION_LABEL } from '../../model/labels';
import type { RelatedBreach, Resolution, Directive } from '../../model/types';
import { BreachListSkeleton } from './BreachList';
import { BreachPage, BreachPager, BreachPagerSkeleton } from './BreachPage';
import './BreachBrowser.css';

// Referred first: those are the real breaches a directive must not hide.
const RESOLUTIONS: Resolution[] = ['referred', 'worked', 'auto-cleared', 'closed-no-action', 'duplicate'];

export function BreachBrowser({
  directive,
  wide,
  pageSize,
  searchRef,
  autoFocus,
  onOpen,
}: {
  directive: Directive;
  wide: boolean;
  pageSize: number;
  searchRef?: RefObject<HTMLInputElement | null>;
  autoFocus?: boolean;
  onOpen: (breach: RelatedBreach) => void;
}) {
  const breaches = useMemo(() => allBreaches(directive), [directive]);
  const [query, setQuery] = useState('');
  const [resolution, setResolution] = useState<Resolution | 'all'>('all');
  const scrollRef = useRef<HTMLDivElement>(null);

  // Search first, so the filter counts describe what the search found.
  const q = query.trim().toLowerCase();
  const found = breaches.filter((i) => `${i.id} ${i.title} ${i.device}`.toLowerCase().includes(q));
  const matching = resolution === 'all' ? found : found.filter((i) => i.resolution === resolution);
  const countOf = (res: Resolution) => found.filter((i) => i.resolution === res).length;

  const turned = usePageTurn((page) => fetchPage(`${directive.id}/${pageSize}/${resolution}/${q}`, page));
  /** Turn to a page, starting from its top row. */
  const turn = (to: number, eased: boolean) => {
    turned.turn(to, eased);
    scrollRef.current?.scrollTo({ top: 0 });
  };
  /** The list itself changed: back to its first page. */
  const restart = () => {
    turned.restart();
    scrollRef.current?.scrollTo({ top: 0 });
  };

  return (
    <div className="mn-inc-browser">
      <label className="mn-search">
        <Search size={14} />
        <input
          ref={searchRef}
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            restart();
          }}
          placeholder="Search ID, title or device"
        />
      </label>

      <div className="mn-tabs mn-inc-filters" role="tablist">
        {(['all', ...RESOLUTIONS] as const).map((res) => (
          <button
            key={res}
            role="tab"
            aria-selected={resolution === res}
            className="mn-tab"
            data-active={resolution === res || undefined}
            data-bad={(res === 'referred' && countOf(res) > 0) || undefined}
            onClick={() => {
              setResolution(res);
              restart();
            }}
          >
            {res === 'all' ? 'All' : RESOLUTION_LABEL[res]}
            <span>{res === 'all' ? found.length : countOf(res)}</span>
          </button>
        ))}
      </div>

      {matching.length ? (
        <BreachPage breaches={matching} pageSize={pageSize} turned={turned} wide={wide} scrollRef={scrollRef} onOpen={onOpen} />
      ) : (
        <div className="mn-inc-scroll" style={{ '--rows': pageSize } as CSSProperties}>
          <div className="mn-empty">No breaches match</div>
        </div>
      )}

      <BreachPager total={matching.length} pageSize={pageSize} page={turned.page} onTurn={turn} />
    </div>
  );
}

/** The browser while its breaches are on their way: `rows` of them, on a page of `pageSize`. Its search and filters
 *  belong to one directive, so they wait with it. */
export function BreachBrowserSkeleton({ pageSize, rows }: { pageSize: number; rows: number }) {
  return (
    <div className="mn-inc-browser" aria-hidden inert>
      <label className="mn-search">
        <Search size={14} />
        <input placeholder="Search ID, title or device" />
      </label>
      <div className="mn-tabs mn-inc-filters">
        {(['all', ...RESOLUTIONS] as const).map((res) => (
          <button key={res} className="mn-tab" data-active={res === 'all' || undefined}>
            {res === 'all' ? 'All' : RESOLUTION_LABEL[res]}
            <span>
              <Word w={res === 'all' ? 14.4 : 7.2} />
            </span>
          </button>
        ))}
      </div>
      <div className="mn-inc-scroll" style={{ '--rows': pageSize } as CSSProperties}>
        <BreachListSkeleton rows={rows} wide={false} />
      </div>
      <BreachPagerSkeleton />
    </div>
  );
}
