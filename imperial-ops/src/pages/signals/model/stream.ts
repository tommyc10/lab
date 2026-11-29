/* What the directives make of the stream. A signal only says which directive it fits; whether that
 * hides it depends on the directive's status right now, so sanctioning a directive on the Directives page
 * changes this page too. */

import type { Directive } from '../../directives/model/types';
import type { Signal, DirectiveAtWork, StreamSignal, Tally } from './types';

/** Work out what became of each signal, given the directives as they stand. */
export function resolve(signals: Signal[], directives: Directive[]): StreamSignal[] {
  const byId = new Map(directives.map((directive) => [directive.id, directive]));
  return signals.map((signal) => {
    const directive = signal.directiveId ? byId.get(signal.directiveId) : undefined;
    return {
      ...signal,
      directive,
      outcome: directive?.status === 'active' ? 'hidden' : signal.fallback,
      wouldHide: directive?.status === 'petitioned',
    };
  });
}

export function tally(signals: StreamSignal[]): Tally {
  const t: Tally = { total: signals.length, hailed: 0, folded: 0, hidden: 0, wouldHide: 0, wouldHideHailed: 0 };
  for (const signal of signals) {
    t[signal.outcome]++;
    if (signal.wouldHide) {
      t.wouldHide++;
      if (signal.outcome === 'hailed') t.wouldHideHailed++;
    }
  }
  return t;
}

/** The active and petitioned directives that signals in this stretch fit, the busiest first. */
export function directivesAtWork(signals: StreamSignal[]): DirectiveAtWork[] {
  const rows = new Map<string, DirectiveAtWork>();
  for (const signal of signals) {
    const directive = signal.directive;
    if (!directive || directive.status === 'inactive') continue;
    const row = rows.get(directive.id) ?? { directive, count: 0, hailed: 0 };
    row.count++;
    if (signal.outcome === 'hailed') row.hailed++;
    rows.set(directive.id, row);
  }
  return [...rows.values()].sort((a, b) => b.count - a.count);
}

/** Below the waterline: hidden, or (while previewing) about to be. */
export const isSunk = (signal: StreamSignal, preview: boolean) => signal.outcome === 'hidden' || (preview && signal.wouldHide);
