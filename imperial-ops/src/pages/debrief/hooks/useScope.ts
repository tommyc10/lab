/* The scope the debrief and projection share: which system, how many weeks back and, for the
 * projection, how many ahead. It's remembered for the session, so moving between the two pages
 * keeps their figures on the same footing. A scope named in the address wins. */

import { useEffect, useState } from 'react';
import { SYSTEMS } from '../data/mockData';
import { DEFAULT_HORIZON, DEFAULT_LOOKBACK, HORIZONS, LOOKBACKS } from '../model/labels';
import type { Horizon, Lookback } from '../model/types';

export interface AnalysisScope {
  systemId: string;
  weeks: Lookback;
  horizon: Horizon;
}

const KEY = 'mn-analysis-scope';

export const isSystem = (id?: string) => id === 'all' || SYSTEMS.some((s) => s.id === id);
const asWeeks = (v?: unknown) => LOOKBACKS.find((w) => String(w) === String(v));
const asHorizon = (v?: unknown) => HORIZONS.find((h) => String(h) === String(v));

/** A pattern id named at the end of an address (…/PAT-04): the card to ring on arrival. */
export const asPattern = (part?: string) => (part && /^PAT-\d+$/.test(part) ? part : null);

function remembered(): AnalysisScope {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
    return {
      systemId: isSystem(saved.systemId) ? saved.systemId : 'all',
      weeks: asWeeks(saved.weeks) ?? DEFAULT_LOOKBACK,
      horizon: asHorizon(saved.horizon) ?? DEFAULT_HORIZON,
    };
  } catch {
    return { systemId: 'all', weeks: DEFAULT_LOOKBACK, horizon: DEFAULT_HORIZON };
  }
}

export function useScope(address: { systemId?: string; weeks?: string; horizon?: string }) {
  const [scope, setScope] = useState<AnalysisScope>(() => {
    const saved = remembered();
    return {
      systemId: isSystem(address.systemId) ? address.systemId! : saved.systemId,
      weeks: asWeeks(address.weeks) ?? saved.weeks,
      horizon: asHorizon(address.horizon) ?? saved.horizon,
    };
  });
  useEffect(() => sessionStorage.setItem(KEY, JSON.stringify(scope)), [scope]);
  const update = (patch: Partial<AnalysisScope>) => setScope((s) => ({ ...s, ...patch }));
  return [scope, update] as const;
}
