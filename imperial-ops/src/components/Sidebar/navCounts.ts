/* The numbers beside the sidebar's pages: only the ones that ask something of a person, so
 * most rows stay bare. Each is worked out from that page's own data, the same way the page
 * works it out, so the sidebar never disagrees with the page it points to.
 *
 * In the real app each of these is that page's own query, kept warm by the data layer. */

import { useMemo } from 'react';
import { NOW } from '../../lib/clock';
import { PEOPLE } from '../../pages/clearance/data/mockData';
import { SAMPLES } from '../../pages/refits/data/mockData';
import { statusOf } from '../../pages/refits/model/refits';
import { lifecycles } from '../../pages/breaches/data/mockData';
import { useDirectivesStore } from '../../pages/directives/hooks/useDirectivesStore';

export interface NavCounts {
  /** Real breaches with the crew right now. */
  open: number;
  /** Refits past their planned end. */
  late: number;
  /** Petitioned directives waiting for a decision. */
  waiting: number;
  /** Summonses nobody has accepted yet. */
  summoned: number;
}

export function useNavCounts(): NavCounts {
  const directives = useDirectivesStore((s) => s.directives);
  return useMemo(() => {
    const now = NOW.getTime();
    // The refits page lets the prototype switch estates; count the one it's showing.
    const refits = SAMPLES[sessionStorage.getItem('mn-refits-sample') === 'busy' ? 'busy' : 'tidy'];
    return {
      open: lifecycles(directives).filter((l) => l.end === 'enriching').length,
      late: refits.filter((w) => statusOf(w, now) === 'overrunning').length,
      waiting: directives.filter((r) => r.status === 'petitioned').length,
      summoned: PEOPLE.filter((p) => p.status === 'summoned').length,
    };
  }, [directives]);
}
