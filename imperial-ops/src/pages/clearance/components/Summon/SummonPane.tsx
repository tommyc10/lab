/* A new summons: who (comm addresses), as what (officer or commander), to see what (the picker).
 * Several people can be summoned at once, to the same clearance: paste the list.
 *
 * The draft stays when the pane is left (Esc, or picking someone in the list), so looking
 * something up mid-summons loses nothing; N brings it back. It can be opened before the people and the
 * streams have landed: the picker is shapes until they do, and the rest works. */

import type { RefObject } from 'react';
import type { Person, Role } from '../../model/types';
import { RoleControl } from '../common/RoleControl';
import { ScopePicker, ScopePickerSkeleton } from '../ScopePicker/ScopePicker';
import { EmailField } from './EmailField';

export interface SummonDraft {
  emails: string[];
  /** Typed into the email field, not yet a chip. */
  text: string;
  role: Role;
  grants: string[];
}

export const EMPTY_SUMMON: SummonDraft = { emails: [], text: '', role: 'officer', grants: [] };

export function SummonPane({
  loading,
  draft,
  onDraft,
  people,
  onOpen,
  emailRef,
  animate,
}: {
  /** The people and the streams are on their way. */
  loading: boolean;
  draft: SummonDraft;
  onDraft: (patch: Partial<SummonDraft>) => void;
  people: Person[];
  onOpen: (person: Person) => void;
  emailRef: RefObject<HTMLInputElement | null>;
  animate: boolean;
}) {
  return (
    <div className="ac-doc" data-animate={animate || undefined}>
      <header>
        <h2 className="ac-title">Summon officers</h2>
        <p className="ac-lead">They get a comm with a link to report for duty, and see only what you tick below. Paste a list to summon several people to the same things.</p>
      </header>

      <section className="ac-sec">
        <h3>Comm address</h3>
        <EmailField emails={draft.emails} text={draft.text} onChange={(emails, text) => onDraft({ emails, text })} people={people} onOpen={onOpen} inputRef={emailRef} />
      </section>

      <section className="ac-sec">
        <h3>Role</h3>
        <RoleControl role={draft.role} onRole={(role) => onDraft({ role })} />
      </section>

      <section className="ac-sec">
        <h3>
          What they can see
          <span className="mn-subtle">Tick a stream, a sub-stream or single crews</span>
        </h3>
        {loading ? <ScopePickerSkeleton /> : <ScopePicker grants={draft.grants} onChange={(grants) => onDraft({ grants })} people={people} />}
      </section>
    </div>
  );
}
