/* The list's view: only what the user chose (tab, search, crew, sort) is stored.
 * The visible directives and the tab counts are worked out from it on every change. */

import { useMemo, useState } from 'react';
import { groupKey, matches, sortDirectives, type ViewState } from '../model/browse';
import type { Directive } from '../model/types';

export function useDirectiveView(directives: Directive[], initial?: Partial<ViewState>) {
  const [view, setView] = useState<ViewState>(() => ({
    status: 'all',
    query: '',
    groupBy: 'crew',
    crewId: 'all',
    sort: 'updated',
    dir: 'desc',
    ...initial,
  }));

  // Crew and search first, so the tab counts describe what the search found.
  const scoped = useMemo(
    () =>
      directives.filter(
        (r) => (view.crewId === 'all' || groupKey(r, view.groupBy) === view.crewId) && matches(r, view.query),
      ),
    [directives, view.groupBy, view.crewId, view.query],
  );

  const counts = useMemo(() => {
    // Unseen holds suggestions, not directives: the page counts those.
    const c = { all: scoped.length, active: 0, inactive: 0, petitioned: 0 };
    scoped.forEach((r) => c[r.status]++);
    return c;
  }, [scoped]);

  // Then the status tab, then the sort.
  const visible = useMemo(
    () => sortDirectives(view.status === 'all' ? scoped : scoped.filter((r) => r.status === view.status), view.sort, view.dir),
    [scoped, view.status, view.sort, view.dir],
  );

  /** Change part of the view, e.g. `update({ query: 'reactor' })`. */
  const update = (patch: Partial<ViewState>) => setView((v) => ({ ...v, ...patch }));

  return { view, update, visible, counts };
}
