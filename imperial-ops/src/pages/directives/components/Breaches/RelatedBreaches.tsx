/* A directive's breaches in its own pane, ten at a time. "View all" opens the same list with search and filters.
 * Give it a `key` of the directive's id, so switching directives starts on the first page. */

import { useMemo, type CSSProperties } from 'react';
import { fetchPage } from '../../data/breachPages';
import { allBreaches } from '../../data/mockData';
import { usePageTurn } from '../../hooks/usePageTurn';
import type { Directive, RelatedBreach } from '../../model/types';
import { BreachListSkeleton } from './BreachList';
import { BreachPage, BreachPager, BreachPagerSkeleton } from './BreachPage';
import './BreachBrowser.css';

const PAGE = 10;

export function RelatedBreaches({ directive, wide, onOpen }: { directive: Directive; wide: boolean; onOpen: (breach: RelatedBreach) => void }) {
  const breaches = useMemo(() => allBreaches(directive), [directive]);
  const turned = usePageTurn((page) => fetchPage(`${directive.id}/${PAGE}/all/`, page));
  return (
    <div className="mn-inc-browser">
      <BreachPage breaches={breaches} pageSize={PAGE} turned={turned} wide={wide} onOpen={onOpen} />
      <BreachPager total={breaches.length} pageSize={PAGE} page={turned.page} onTurn={turned.turn} />
    </div>
  );
}

/** While the directive itself is on its way: a full page. Every directive has at least that many. */
export function RelatedBreachesSkeleton({ wide }: { wide: boolean }) {
  return (
    <div className="mn-inc-browser" aria-hidden inert>
      <div className="mn-inc-scroll" data-wide={wide || undefined} style={{ '--rows': PAGE } as CSSProperties}>
        <BreachListSkeleton rows={PAGE} wide={wide} />
      </div>
      <BreachPagerSkeleton />
    </div>
  );
}
