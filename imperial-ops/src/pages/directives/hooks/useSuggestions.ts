/* The overnight suggestions still waiting for a decision, each with what it catches and the
 * directive it would become. Tightening a threshold recomputes both. `recent` are the last three
 * refreshes' (the overnight block), `unseen` the older ones (the Unseen tab). In the
 * real app this is a query for each, plus mutations for petition and dismiss. */

import { useMemo, useState } from 'react';
import { SUGGESTIONS } from '../data/overnightData';
import { asDirective, isUnseen, matchSuggestion, type Suggestion, type SuggestionMatch } from '../model/suggestions';
import type { Directive } from '../model/types';

/** A suggestion, ready to show. */
export interface Suggested {
  suggestion: Suggestion;
  threshold: number;
  match: SuggestionMatch;
  /** It in the shape of the directive it would become (see asDirective). */
  directive: Directive;
}

export function useSuggestions() {
  // Petitioned or dismissed: either way it has left the list.
  const [handled, setHandled] = useState<string[]>([]);
  const [thresholds, setThresholds] = useState<Record<string, number>>({});

  const open = useMemo(
    () =>
      SUGGESTIONS.filter((s) => !handled.includes(s.id)).map((suggestion): Suggested => {
        const threshold = thresholds[suggestion.id] ?? suggestion.threshold.suggested;
        const match = matchSuggestion(suggestion, threshold);
        return { suggestion, threshold, match, directive: asDirective(suggestion, match, threshold) };
      }),
    [handled, thresholds],
  );

  return {
    recent: useMemo(() => open.filter((item) => !isUnseen(item.suggestion)), [open]),
    unseen: useMemo(() => open.filter((item) => isUnseen(item.suggestion)), [open]),
    handle: (id: string) => setHandled((ids) => [...ids, id]),
    restore: (id: string) => setHandled((ids) => ids.filter((handledId) => handledId !== id)),
    /** `null` puts the threshold back where the fleet computer suggested it. */
    setThreshold: (s: Suggestion, value: number | null) => setThresholds((t) => ({ ...t, [s.id]: value ?? s.threshold.suggested })),
  };
}
