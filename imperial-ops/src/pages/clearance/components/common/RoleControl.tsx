/* Officer or commander: a segmented control, and a sentence saying what the choice means. While it's
 * not known yet which someone is (`role` is null), neither is chosen and it can't be changed. */

import { Word } from '../../../../components/Skeleton';
import { ROLE_LABEL } from '../../model/people';
import type { Role } from '../../model/types';

const MEANS: Record<Role, string> = {
  officer: 'Sees what’s ticked below, and nothing else.',
  commander: 'Sees what’s ticked below, and can also summon people and change anyone’s clearance.',
};

export function RoleControl({ role, onRole, disabled }: { role: Role | null; onRole?: (role: Role) => void; disabled?: boolean }) {
  return (
    <div className="ac-role" inert={!role}>
      <div className="mn-tabs ac-segmented" role="radiogroup" aria-label="Role">
        {(['officer', 'commander'] as const).map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={role === r}
            className="mn-tab"
            data-active={role === r || undefined}
            onClick={() => onRole?.(r)}
            disabled={disabled}
          >
            {ROLE_LABEL[r]}
          </button>
        ))}
      </div>
      <span className="ac-role-means">{role ? MEANS[role] : <Word w={257} />}</span>
    </div>
  );
}
