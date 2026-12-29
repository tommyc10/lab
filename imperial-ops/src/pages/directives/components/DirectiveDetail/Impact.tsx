/* What the directive hides, or would, over its evidence window: one sentence under the decision. */

import { estimateImpact } from '../../model/policy';
import type { Directive } from '../../model/types';

export function Impact({ directive }: { directive: Directive }) {
  const { silenced, hoursSaved } = estimateImpact(directive);
  const window = directive.evidence.window.toLowerCase().replace(/^rolling /, 'the last ').replace(/^last /, 'the last ');
  return (
    <p>
      {directive.status === 'active' ? 'Hid' : 'Would hide'} <strong>{silenced.toLocaleString('en-GB')}</strong> {silenced === 1 ? 'breach' : 'breaches'} over{' '}
      {window}, saving <strong>{hoursSaved}h</strong>.
    </p>
  );
}
