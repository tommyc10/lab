/* Where the directives live. Components read them with `useDirectivesStore((s) => s.directives)`.
 * `apply()` is the only thing that ever changes a directive's status, `petition()` the only thing that
 * adds one, and `flag()` / `unflag()` the only things that touch its not-chatter note.
 * In the real app this becomes a data-fetching query plus mutations that call the API. */

import { create } from 'zustand';
import { NOW } from '../../../lib/clock';
import { CURRENT_USER, DIRECTIVES } from '../data/mockData';
import { ACTION_PAST, NEXT_STATUS, needsOverride, turnsOn } from '../model/policy';
import type { RecordEntry, ChatterFlag, Directive, DirectiveAction, DirectiveWindow } from '../model/types';
import { isUpcoming, startsLater } from '../model/window';

interface DirectivesState {
  directives: Directive[];
  /** `window`: turned on for a while, rather than until someone turns it off. */
  apply: (id: string, action: DirectiveAction, reason: string, override: boolean, window?: DirectiveWindow | null) => Directive;
  /** Add a directive that a person has just petitioned from an overnight suggestion. */
  petition: (directive: Directive) => void;
  /** Mark what the directive matches as not chatter, or change the note. The directive carries on as it is. */
  flag: (id: string, note: string) => Directive;
  unflag: (id: string) => Directive;
  /** Undo a removal: the note back, and the removal's entry gone from the log. Nothing else that
   *  has happened to the directive since is touched. */
  unremove: (id: string, flag: ChatterFlag, removal: RecordEntry) => void;
}

export const useDirectivesStore = create<DirectivesState>((set, get) => {
  /** Change one directive and log it. Untouched directives stay exactly the same object; the changed one is
   *  a new object, never an edit of the old one: that's how React notices the change. */
  const change = (id: string, entry: Omit<RecordEntry, 'at' | 'actor'>, patch: (r: Directive) => Partial<Directive>) => {
    const at = NOW.toISOString();
    let updated!: Directive;
    set({
      directives: get().directives.map((r) => {
        if (r.id !== id) return r;
        updated = { ...r, ...patch(r), record: [...r.record, { at, actor: CURRENT_USER, ...entry }] };
        return updated;
      }),
    });
    return updated;
  };

  return {
    directives: DIRECTIVES,
    petition: (directive) => set({ directives: [directive, ...get().directives] }),
    apply: (id, action, reason, override, window = null) => {
      const directive = get().directives.find((r) => r.id === id)!;
      const on = turnsOn(action);
      // Given a window that starts later, the directive waits for it instead of turning on.
      const waits = on && window !== null && startsLater(window, NOW);
      return change(
        id,
        {
          action: ACTION_PAST[action],
          reason: reason.trim(),
          override: needsOverride(directive, action) ? override : undefined,
          window: on ? (window ?? undefined) : isUpcoming(directive) ? directive.window : undefined,
        },
        () => ({ status: waits ? 'inactive' : NEXT_STATUS[action], window: on ? (window ?? undefined) : undefined, updatedAt: NOW.toISOString() }),
      );
    },
    flag: (id, note) => change(id, { action: 'flagged', reason: note.trim() }, () => ({ flag: { note: note.trim(), by: CURRENT_USER, at: NOW.toISOString() } })),
    unremove: (id, flag, removal) =>
      set({ directives: get().directives.map((r) => (r.id === id ? { ...r, flag, record: r.record.filter((e) => e !== removal) } : r)) }),
    unflag: (id) => change(id, { action: 'unflagged', reason: 'Took the not-chatter note off.' }, () => ({ flag: undefined })),
  };
});
