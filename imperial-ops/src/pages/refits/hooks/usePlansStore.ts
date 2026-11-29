/* Where the refit plans live, one per run of a refit (keyed by Refit.key), so
 * they stay put while you move between pages. In the real app this becomes a data-fetching
 * query plus mutations that call the API. */

import { create } from 'zustand';
import { PLANS } from '../data/planData';
import { endedNow, extended } from '../model/plans';
import type { RefitPlan } from '../model/types';

interface PlansState {
  plans: Record<string, RefitPlan>;
  /** Start a plan, or save a change to one. A new plan is given its number here. */
  save: (plan: RefitPlan) => RefitPlan;
  /** End a plan now. Held dispatches still get their settle time. */
  end: (refitKey: string, now: number) => void;
  /** Drop a plan that hasn't started. */
  cancel: (refitKey: string) => void;
  /** Another hour for a plan the work has outrun. */
  extend: (refitKey: string, now: number, by: number) => void;
  /** Send a held dispatch to the queue now. */
  send: (refitKey: string, dispatchId: string, now: number) => void;
}

let last = 412;

export const usePlansStore = create<PlansState>((set, get) => {
  const change = (key: string, fn: (p: RefitPlan) => RefitPlan) => set({ plans: { ...get().plans, [key]: fn(get().plans[key]) } });
  return {
    plans: Object.fromEntries(PLANS.map((p) => [p.refitKey, p])),
    save: (plan) => {
      const saved = plan.id ? plan : { ...plan, id: `MNT-0${++last}` };
      set({ plans: { ...get().plans, [saved.refitKey]: saved } });
      return saved;
    },
    end: (key, now) => change(key, (p) => endedNow(p, now)),
    cancel: (key) => {
      const plans = { ...get().plans };
      delete plans[key];
      set({ plans });
    },
    extend: (key, now, by) => change(key, (p) => extended(p, now, by)),
    send: (key, dispatchId, now) => change(key, (p) => ({ ...p, sent: { ...p.sent, [dispatchId]: now } })),
  };
});
