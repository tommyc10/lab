/* The refit plan form: which refit it's open for, what's been filled in, and
 * submitting it. The page owns it, so its one key listener can give Esc and ⌘↵ to the form
 * while it's open (see useKeyboardShortcuts); the form itself is only the view. */

import { createElement, useState } from 'react';
import { toast } from 'sonner';
import { CURRENT_USER } from '../../directives/data/mockData';
import { MIN_REASON } from '../../directives/model/policy';
import { PlanToast } from '../components/RefitPlan/PlanToast';
import { applied, draftFor, draftOf, type PlanDraft } from '../model/plans';
import type { Refit, RefitPlan } from '../model/types';
import { usePlansStore } from './usePlansStore';

export interface PlanForm {
  /** The refit the form is open for, or null when it's closed. */
  refitKey: string | null;
  draft: PlanDraft | null;
  /** The plan being changed, when it isn't a new one. */
  editing?: RefitPlan;
  /** Opened with the keyboard: appear at once. With the pointer: arrive. */
  via: 'key' | 'pointer';
  /** Submit was pressed, so show what's missing. */
  attempted: boolean;
  open: (w: Refit, plan: RefitPlan | undefined, now: number, via: 'key' | 'pointer') => void;
  close: () => void;
  change: (patch: Partial<PlanDraft>) => void;
  submit: (now: number) => void;
}

export function usePlanForm(): PlanForm {
  const save = usePlansStore((s) => s.save);
  const [state, setState] = useState<{ refitKey: string | null; draft: PlanDraft | null; editing?: RefitPlan; via: 'key' | 'pointer'; attempted: boolean }>({
    refitKey: null,
    draft: null,
    via: 'pointer',
    attempted: false,
  });

  return {
    ...state,
    open: (w, plan, now, via) => {
      const draft = plan ? draftOf(plan) : draftFor(w, now);
      if (draft) setState({ refitKey: w.key, draft, editing: plan, via, attempted: false });
    },
    close: () => setState({ refitKey: null, draft: null, via: 'pointer', attempted: false }),
    change: (patch) => setState((s) => (s.draft ? { ...s, draft: { ...s.draft, ...patch } } : s)),
    submit: (now) => {
      const { draft, refitKey, editing } = state;
      if (!draft || !refitKey) return;
      if (draft.reason.trim().length < MIN_REASON) return setState({ ...state, attempted: true });
      const base: RefitPlan = editing ?? { id: '', refitKey, devices: [], stretches: [], settle: 0, by: CURRENT_USER, reason: '', sent: {} };
      const saved = save(applied(draft, base, now, CURRENT_USER));
      toast.custom(() => createElement(PlanToast, { plan: saved, changed: !!editing }));
      setState({ refitKey: null, draft: null, via: 'pointer', attempted: false });
    },
  };
}
