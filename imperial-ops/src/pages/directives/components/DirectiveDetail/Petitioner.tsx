/* Who petitioned the directive. The fleet computer gets a bot icon; a person gets their initials. */

import { Bot } from 'lucide-react';
import { ago } from '../../../../lib/format';
import type { Directive } from '../../model/types';
import './Petitioner.css';

/** "TK-421" → "T4", "Grand Moff Tarkin" → "MT" */
const initials = (name: string) =>
  name
    .split(/[\s.-]+/)
    .filter(Boolean)
    .slice(-2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

export function Petitioner({ directive }: { directive: Directive }) {
  const human = directive.source === 'officer';
  const name = human ? directive.sourceDetail.replace(/^Suggested by /, '') : directive.sourceDetail;
  return (
    <div className="mn-petitioner">
      <span className="mn-petitioner-avatar" aria-hidden="true">
        {human ? initials(name) : <Bot size={16} />}
      </span>
      <div className="mn-petitioner-text">
        <div className="mn-petitioner-name">{name}</div>
        <div className="mn-subtle">
          {human ? 'Officer' : 'Fleet computer'} · petitioned {ago(directive.createdAt)}
        </div>
      </div>
    </div>
  );
}
