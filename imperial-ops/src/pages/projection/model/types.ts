/* The shape of the projection: what the next few weeks should hold, built from the debrief's
 * dispatches and patterns (src/pages/debrief/model). Every number on the page comes from
 * model/projection.ts. */

import type { CauseKey, Horizon, Lookback, PatternEvidence } from '../../debrief/model/types';


export interface ProjectionScope {
  systemId: string;
  weeks: Lookback;
  horizon: Horizon;
}

export interface HistoryPoint {
  start: string;
  actual: number;
  /** What the projection said a week before, for the weeks it was tried on. */
  predicted: number | null;
}

export interface AheadPoint {
  start: string;
  expected: number;
  low: number;
  high: number;
}

export interface SystemRisk {
  id: string;
  name: string;
  expected: number;
  low: number;
  high: number;
  /** Dispatches in the same number of weeks just gone. */
  previous: number;
}

export interface DayRisk {
  date: string;
  expected: number;
  /** 0 to 4: how busy the day should be, against the others shown. */
  level: number;
  /** Ids of the predictions due that day. */
  predictions: string[];
}

export interface Prediction {
  id: string;
  evidence: PatternEvidence;
  /** The first day it's due, ISO date. */
  next: string;
  /** Every day it's due in the horizon. */
  dates: string[];
  likelihood: number;
  /** Dispatches it should raise across the horizon. */
  expectedDispatches: number;
  /** Likely to become a breach, not just a dispatch. */
  likelyBreach: boolean;
}

export interface CauseOutlook {
  key: CauseKey;
  label: string;
  last: number;
  next: number;
}

export interface Projection {
  scope: ProjectionScope;
  history: HistoryPoint[];
  ahead: AheadPoint[];
  /** One minus the mean error of the one-week-ahead projections tried on recent weeks. */
  accuracy: number;
  totals: {
    expected: number;
    low: number;
    high: number;
    breaches: number;
    /** Dispatches in the same number of weeks just gone. */
    previous: number;
    previousBreaches: number;
  };
  systems: SystemRisk[];
  days: DayRisk[];
  peak: DayRisk;
  predictions: Prediction[];
  causes: CauseOutlook[];
}
