/* One person: who they are, their role, what they can see (the picker, changed in place),
 * what's changed before, and the way to take their clearance away.
 *
 * There's no edit mode. Ticking anything starts a draft, which the change bar saves; the
 * sentence at the top follows the ticks as they change, so it always says what they'd see. */

import { ago } from '../../../../lib/format';
import { STREAMS } from '../../data/mockData';
import { initials } from '../../model/people';
import { coveredCrews, crewsIn, plural, ALL_CREWS } from '../../model/scopes';
import type { Draft, Person } from '../../model/types';
import { RoleControl } from '../common/RoleControl';
import { ScopePicker } from '../ScopePicker/ScopePicker';

export function PersonPane({
  person,
  draft,
  onEdit,
  others,
  isMe,
  onResend,
  onRemove,
  animate,
}: {
  person: Person;
  draft: Draft;
  onEdit: (patch: Partial<Draft>) => void;
  /** Everyone else, whose clearance can be copied. */
  others: Person[];
  /** The signed-in commander, who can't change their own clearance. */
  isMe: boolean;
  onResend: () => void;
  onRemove: () => void;
  /** Picked with the pointer: rise in. From the keyboard: simply there. */
  animate: boolean;
}) {
  const summoned = person.status === 'summoned';
  return (
    <div className="ac-doc" data-animate={animate || undefined}>
      <header className="ac-head">
        <span className="mn-avatar ac-head-avatar" data-summoned={summoned || undefined} aria-hidden>
          {initials(person.name)}
        </span>
        <div className="ac-head-text">
          <h2 className="ac-title">{person.name}</h2>
          <div className="ac-head-meta">
            <span className="mn-truncate">{person.email}</span>
            <span className="ac-sep" />
            {summoned ? (
              <>
                <span className="ac-status">
                  <span className="mn-dot" data-status="petitioned" />
                  Summoned {ago(person.summonedAt)}, not signed in yet
                </span>
                <button type="button" className="mn-link ac-resend" onClick={onResend}>
                  Send again
                </button>
              </>
            ) : (
              <span className="ac-status">
                <span className="mn-dot" data-status="active" />
                Signed in {ago(person.lastSeen!)}
              </span>
            )}
          </div>
        </div>
      </header>

      <Summary person={person} draft={draft} />

      {isMe && <p className="ac-note">This is you. Another commander can change your clearance, so nobody can lock themselves out.</p>}

      <section className="ac-sec">
        <h3>Role</h3>
        <RoleControl role={draft.role} onRole={(role) => onEdit({ role })} disabled={isMe} />
      </section>

      <section className="ac-sec">
        <h3>
          What they can see
          <span className="mn-subtle">Tick a stream, a sub-stream or single crews</span>
        </h3>
        <ScopePicker key={person.id} grants={draft.grants} saved={person.grants} onChange={(grants) => onEdit({ grants })} people={others} disabled={isMe} />
      </section>

      <section className="ac-sec">
        <h3>History</h3>
        <ol className="ac-history">
          {person.history.map((change, i) => (
            <li key={i}>
              <span>{change.text}</span>
              <span className="mn-subtle">
                {change.by} · {ago(change.at)}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {!isMe && (
        <section className="ac-sec ac-remove">
          <h3>{summoned ? 'Withdraw the summons' : 'Revoke clearance'}</h3>
          <p className="ac-p">
            {summoned
              ? 'The link in their email stops working. You can undo this straight after.'
              : 'They’re signed out at once and lose everything above. You can undo this straight after.'}
          </p>
          <button type="button" className="mn-btn" data-variant="danger" onClick={onRemove}>
            {summoned ? 'Withdraw summons' : 'Revoke clearance'}
          </button>
        </section>
      )}
    </div>
  );
}

/** The sentence under the name: what they see, as the ticks now stand. */
function Summary({ person, draft }: { person: Person; draft: Draft }) {
  const covered = coveredCrews(draft.grants);
  const streams = STREAMS.filter((s) => crewsIn(s).some((g) => covered.has(g.id))).length;
  const will = person.status === 'summoned';
  if (!covered.size) return <p className="ac-lead">{will ? 'Will see nothing once they sign in.' : 'Sees nothing.'} Tick what they should see below.</p>;
  return (
    <p className="ac-lead">
      {will ? 'Will see ' : 'Sees '}
      <strong>{covered.size}</strong> of {plural(ALL_CREWS.length, 'crew')}, in <strong>{plural(streams, 'stream')}</strong>
      {will ? ', once they sign in.' : '.'}
    </p>
  );
}
