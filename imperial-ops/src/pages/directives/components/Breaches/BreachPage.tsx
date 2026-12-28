/* One page of breaches, the wait for the next, and what's said if it doesn't come.
 *
 * The box is a full page tall whatever it holds, so the pager stays under the pointer. While a page
 * is on its way its rows are shapes, as many as will land, in the table's own columns. Each row's
 * shapes then fade into its words, from the top row down. */

import { useLayoutEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { ChevronLeft, ChevronRight, CloudOff } from 'lucide-react';
import { Word } from '../../../../components/Skeleton';
import { startSheen } from '../../../../hooks/useSheen';
import type { PageTurn } from '../../hooks/usePageTurn';
import type { RelatedBreach } from '../../model/types';
import { BreachList, BreachListSkeleton } from './BreachList';
import './BreachPage.css';

export function BreachPage({
  breaches,
  pageSize,
  turned,
  wide,
  scrollRef,
  onOpen,
}: {
  /** All of them: the page is cut from these. */
  breaches: RelatedBreach[];
  pageSize: number;
  turned: PageTurn;
  wide: boolean;
  scrollRef?: RefObject<HTMLDivElement | null>;
  onOpen: (breach: RelatedBreach) => void;
}) {
  const { page, shown, phase, turn } = turned;
  const waiting = phase === 'asked' || phase === 'shapes';
  const box = useRef<HTMLDivElement>(null);

  // One light per wait, from the table's left edge.
  useLayoutEffect(() => {
    if (phase === 'shapes') startSheen(box.current!);
  }, [phase]);

  return (
    // --rows reserves a full page of height inline, so a short last page doesn't shrink the box.
    <div className="mn-inc-scroll" ref={scrollRef} data-wide={wide || undefined} style={{ '--rows': pageSize } as CSSProperties} aria-busy={waiting}>
      <div className="mn-inc-page" ref={box} tabIndex={-1} data-phase={phase}>
        {phase !== 'shapes' && phase !== 'failed' && (
          <div key={shown} inert={waiting}>
            <BreachList breaches={breaches.slice(shown * pageSize, (shown + 1) * pageSize)} wide={wide} onOpen={onOpen} />
          </div>
        )}
        {(phase === 'shapes' || phase === 'landing') && (
          <div key="shapes" className="mn-inc-shapes">
            <BreachListSkeleton rows={Math.min(pageSize, breaches.length - page * pageSize)} wide={wide} />
          </div>
        )}
        {phase === 'failed' && (
          <div className="mn-breaches mn-inc-failed" role="alert">
            <CloudOff size={18} aria-hidden />
            <p>
              <strong>Couldn’t load page {page + 1}.</strong>
              Check your connection and try again.
            </p>
            <button
              className="mn-btn"
              onClick={(e) => {
                box.current?.focus(); // the button is about to go
                turn(page, e.detail > 0);
              }}
            >
              Try again
            </button>
          </div>
        )}
      </div>
      <span className="mn-sr" role="status">
        {waiting && `Fetching page ${page + 1}…`}
      </span>
    </div>
  );
}

export function BreachPager({ total, pageSize, page, onTurn }: { total: number; pageSize: number; page: number; onTurn: (to: number, eased: boolean) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const first = page * pageSize + 1;
  const last = Math.min(first + pageSize - 1, total);
  return (
    <div className="mn-inc-pager">
      <span className="mn-subtle" aria-live="polite">
        {total ? `${first === last ? last : `${first}–${last}`} of ${total}` : '0 breaches'}
      </span>
      <span className="mn-subtle">
        Page {page + 1} of {pages}
      </span>
      {/* `detail` is 0 for a press from the keyboard. */}
      <button className="mn-icon-btn" disabled={page === 0} onClick={(e) => onTurn(page - 1, e.detail > 0)} aria-label="Previous page">
        <ChevronLeft size={15} />
      </button>
      <button className="mn-icon-btn" disabled={page >= pages - 1} onClick={(e) => onTurn(page + 1, e.detail > 0)} aria-label="Next page">
        <ChevronRight size={15} />
      </button>
    </div>
  );
}

/** The pager while the list itself is on its way. */
export const BreachPagerSkeleton = () => (
  <div className="mn-inc-pager">
    <span className="mn-subtle">
      <Word w={64} />
    </span>
    <span className="mn-subtle">
      <Word w={62} />
    </span>
    <button className="mn-icon-btn" disabled>
      <ChevronLeft size={15} />
    </button>
    <button className="mn-icon-btn" disabled>
      <ChevronRight size={15} />
    </button>
  </div>
);
