/* The decision form's brain: which directive and action it's for, the reason typed so far,
 * whether the override is confirmed, and submitting. It knows nothing about how the
 * form looks; that's the Composer's job.
 *
 * Submitting isn't instant: the fleet computer takes a moment to apply a decision (APPLYING_MS,
 * standing in for the backend; the mock store itself answers at once). Meanwhile the form
 * stays, says so, and can't be changed or closed; then the decision lands and the form goes. */

import { useRef, useState } from 'react';
import { NOW } from '../../../lib/clock';
import { turnsOn, validate } from '../model/policy';
import type { Directive, DirectiveAction } from '../model/types';
import { pickedFrom, windowOf, type Picked, type Span } from '../model/window';
import { useDirectivesStore } from './useDirectivesStore';

/** How long the fleet computer takes to apply a decision, in the mock. */
const APPLYING_MS = 900;

export function useDecision(onDone?: (directive: Directive, action: DirectiveAction, reason: string, via: 'key' | 'pointer') => void) {
  const apply = useDirectivesStore((s) => s.apply);
  // The page can change while a decision is applied (another tab, another row), so it lands on the latest one.
  const done = useRef(onDone);
  done.current = onDone;
  const [target, setTarget] = useState<{ directive: Directive; action: DirectiveAction } | null>(null);
  const [reason, setReason] = useState('');
  const [override, setOverride] = useState(false);
  // Errors only show after the first submit attempt, not while someone is still typing.
  const [attempted, setAttempted] = useState(false);
  // Submitted, and waiting for the fleet computer.
  const [applying, setApplying] = useState(false);
  // Turning a directive on: until someone turns it off, or for a while (see model/window.ts).
  const [span, setSpan] = useState<Span>('ongoing');
  const [picked, setPicked] = useState<Picked>(() => pickedFrom(NOW));

  const directiveWindow = target && turnsOn(target.action) ? windowOf(span, picked, NOW) : null;
  const check = target ? validate(target.directive, target.action, reason, override, directiveWindow, NOW) : null;

  return {
    target,
    reason,
    setReason,
    override,
    setOverride,
    attempted,
    applying,
    check,
    span,
    setSpan,
    picked,
    setPicked,
    directiveWindow,
    open(directive: Directive, action: DirectiveAction) {
      setTarget({ directive, action });
      setReason('');
      setOverride(false);
      setAttempted(false);
      setApplying(false);
      setSpan('ongoing');
      setPicked(pickedFrom(NOW));
    },
    close() {
      if (!applying) setTarget(null);
    },
    submit(via: 'key' | 'pointer') {
      if (!target || !check || applying) return false;
      setAttempted(true);
      if (!check.ok) return false;
      setApplying(true);
      const { directive, action } = target;
      setTimeout(() => {
        const updated = apply(directive.id, action, reason, override, directiveWindow);
        done.current?.(updated, action, reason, via);
        setTarget(null);
        setApplying(false);
      }, APPLYING_MS);
      return true;
    },
  };
}

export type Decision = ReturnType<typeof useDecision>;
