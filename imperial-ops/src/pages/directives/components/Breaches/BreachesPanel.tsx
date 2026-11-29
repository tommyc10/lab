/* The breach browser as a panel that slides in over the detail pane ("View all").
 * It keeps the action buttons in its header, so the decision is always one click away. */

import type { RefObject } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { RelatedBreach, Directive, DirectiveAction } from '../../model/types';
import { ActionButtons } from '../common/ActionButtons';
import { BreachBrowser } from './BreachBrowser';
import './BreachesPanel.css';

export function BreachesPanel({
  directive,
  wide,
  searchRef,
  onAction,
  onOpenBreach,
  onClose,
}: {
  directive: Directive;
  wide: boolean;
  searchRef: RefObject<HTMLInputElement | null>;
  onAction: (action: DirectiveAction) => void;
  onOpenBreach: (breach: RelatedBreach) => void;
  onClose: () => void;
}) {
  return (
    <section className="mn-inc-panel" aria-label={`Breaches matched by ${directive.id}`}>
      <header className="mn-inc-head">
        <button className="mn-icon-btn" onClick={onClose} aria-label="Back to directive" title="Back (Esc)">
          <ArrowLeft size={15} />
        </button>
        <div className="mn-inc-title">
          <div>
            Breaches matched <span className="mn-subtle">{directive.breachCount}</span>
          </div>
          <div className="mn-subtle mn-truncate">
            {directive.id} · {directive.name}
          </div>
        </div>
        <div className="mn-inc-actions">
          <ActionButtons directive={directive} onAction={onAction} />
        </div>
      </header>
      <BreachBrowser directive={directive} wide={wide} pageSize={50} searchRef={searchRef} autoFocus onOpen={onOpenBreach} />
    </section>
  );
}
