/* "Not chatter": a note on a directive, from someone who knows that what it matches matters, for
 * whoever reads the directive next. It changes nothing about the directive, which carries on as it is
 * (silencing, or not); it's there to be read, and can be ignored. One per directive: writing it
 * again replaces it, and the ship’s log keeps every version.
 *
 * The editor owns its keys (data-own-keys): Esc cancels and ⌘↵ saves; Enter is a new line. */

import { useState } from 'react';
import { Flag } from 'lucide-react';
import { ago } from '../../../../lib/format';
import type { Directive } from '../../model/types';
import '../Composer/Composer.css';
import './ChatterNote.css';

/** The header's way in, while the directive has no note. */
export function FlagButton({ onClick }: { /** Left out while there's no directive to mark yet: the button is there, and does nothing. */ onClick?: () => void }) {
  return (
    <button className="mn-btn mn-btn-ghost mn-flag-btn" onClick={onClick} inert={!onClick}>
      <Flag size={14} aria-hidden /> Mark not chatter
    </button>
  );
}

/** The header's marker, beside the status, once the directive has one. */
export function FlagBadge() {
  return (
    <span className="mn-badge mn-flag-badge">
      <Flag size={12} aria-hidden /> Not chatter
    </span>
  );
}

export function ChatterNote({
  directive,
  editing,
  onEdit,
  onSave,
  onRemove,
}: {
  directive: Directive;
  editing: boolean;
  onEdit: (open: boolean) => void;
  onSave: (note: string) => void;
  onRemove: () => void;
}) {
  const flag = directive.flag;
  if (editing) return <Editor key={directive.id} initial={flag?.note ?? ''} changing={!!flag} onCancel={() => onEdit(false)} onSave={onSave} />;
  if (!flag) return null;
  return (
    <section className="mn-note" aria-label="Not chatter" tabIndex={-1}>
      <div className="mn-note-head">
        <Flag size={13} aria-hidden />
        <span className="mn-note-title">Not chatter</span>
        <span className="mn-note-tools">
          <button className="mn-link" onClick={() => onEdit(true)}>
            Edit
          </button>
          <button className="mn-link" onClick={onRemove}>
            Remove
          </button>
        </span>
      </div>
      <q className="mn-note-text">{flag.note}</q>
      <div className="mn-note-by">
        {flag.by} · {ago(flag.at)}
      </div>
    </section>
  );
}

function Editor({ initial, changing, onCancel, onSave }: { initial: string; changing: boolean; onCancel: () => void; onSave: (note: string) => void }) {
  const [note, setNote] = useState(initial);
  const ok = note.trim().length > 0;
  const save = () => ok && onSave(note);
  return (
    <form
      className="mn-note"
      data-editing
      data-new={!changing || undefined}
      data-own-keys
      aria-label="Write the not-chatter note"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onCancel();
        } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          save();
        }
      }}
    >
      <div className="mn-note-head">
        <Flag size={13} aria-hidden />
        <span className="mn-note-title">{changing ? 'Change the note' : 'Mark not chatter'}</span>
      </div>
      <p className="mn-note-help">A note for whoever reads this next. It doesn’t change what the directive does.</p>
      <label className="mn-field">
        <textarea
          autoFocus
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What did you see that wasn't chatter?"
          aria-label="Note"
        />
      </label>
      <div className="mn-note-foot">
        <button type="button" className="mn-btn mn-btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="mn-btn" disabled={!ok}>
          Save note
        </button>
      </div>
    </form>
  );
}
