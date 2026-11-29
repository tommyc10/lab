/* The fleet computer "backtesting" a directive while the decision form is open.
 * Faked with a 2.4s timer; the real app calls the backtest API here. */

import { useEffect, useState } from 'react';
import { estimateImpact } from '../model/policy';
import type { Impact, Directive } from '../model/types';

export function useBacktest(directive: Directive | null, enabled: boolean) {
  const [result, setResult] = useState<Impact | null>(null);
  useEffect(() => {
    setResult(null);
    if (!directive || !enabled) return;
    const timer = setTimeout(() => setResult(estimateImpact(directive)), 2400);
    return () => clearTimeout(timer); // cancelled if the form closes first
  }, [directive, enabled]);
  return result;
}
