/* The station, as the bridge sees it: the last hour of signals (kept up to date), the
 * directives and the refits, read into a queue and a reading per crew. */

import { useMemo } from 'react';
import { NOW } from '../../../lib/clock';
import { useSignalStream } from '../../signals/hooks/useSignalStream';
import { directivesAtWork, tally } from '../../signals/model/stream';
import { SAMPLES } from '../../refits/data/mockData';
import { sortRefits } from '../../refits/model/refits';
import { useDirectivesStore } from '../../directives/hooks/useDirectivesStore';
import { crewReadings, needs, type Station } from '../model/station';

export function useStation(): Station {
  const directives = useDirectivesStore((s) => s.directives);
  const { now, signals } = useSignalStream();
  // The change calendar runs on the prototype's frozen clock, and shows whichever sample
  // estate was last picked on its own page, so this page and that one agree.
  const refitsNow = NOW.getTime();
  const refits = useMemo(
    () => sortRefits(SAMPLES[sessionStorage.getItem('mn-refits-sample') === 'busy' ? 'busy' : 'tidy'], refitsNow),
    [refitsNow],
  );

  const counts = useMemo(() => tally(signals), [signals]);
  const atWork = useMemo(() => directivesAtWork(signals), [signals]);
  const queue = useMemo(() => needs(refits, refitsNow, directives, atWork), [refits, refitsNow, directives, atWork]);
  const crews = useMemo(() => crewReadings(signals, now, refits, refitsNow, directives), [signals, now, refits, refitsNow, directives]);

  return { now, signals, counts, queue, crews };
}
