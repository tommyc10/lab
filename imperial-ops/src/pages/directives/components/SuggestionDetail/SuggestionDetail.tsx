/* The selected overnight suggestion. It is laid out exactly like a directive (see DirectiveDetail) and
 * built from the same sections, because it is the directive it would become. What differs is the
 * decision: petition it, which puts it in the queue for sanction, or dismiss it. */

import type { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { crewById } from '../../data/mockData';
import type { Suggested } from '../../hooks/useSuggestions';
import type { PaneMode } from '../../hooks/usePaneMode';
import { SOURCE_LABEL } from '../../model/labels';
import { canTighten, isUnseen, movesWords, nightDate, nightWords, seenAgainWords, thresholdLabel } from '../../model/suggestions';
import type { RelatedBreach } from '../../model/types';
import { NightSwarm } from '../common/NightSwarm';
import { BreachList } from '../Breaches/BreachList';
import { Evidence } from '../DirectiveDetail/Evidence';
import { Impact } from '../DirectiveDetail/Impact';
import { Stats } from '../DirectiveDetail/Stats';
import './SuggestionDetail.css';

export function SuggestionDetail({
  suggested: { suggestion, threshold, match, directive },
  mode,
  toolbar,
  arrive,
  onPetition,
  onDismiss,
  onThreshold,
  onOpenBreach,
}: {
  suggested: Suggested;
  mode: PaneMode;
  toolbar?: ReactNode;
  /** Not 0 for a moment after the threshold is moved with the pointer: the numbers it changed arrive. */
  arrive?: number;
  onPetition: () => void;
  onDismiss: () => void;
  /** Move the threshold; `null` puts it back where it was suggested. */
  onThreshold: (value: number | null) => void;
  onOpenBreach: (breach: RelatedBreach) => void;
}) {
  const crew = crewById(directive.crewId);
  const wide = mode !== 'narrow';
  const { safe, suggested } = suggestion.threshold;
  const seen = seenAgainWords(suggestion);
  const tighten = canTighten(suggestion, match, threshold) && safe !== undefined ? () => onThreshold(safe) : null;

  const header = (
    <>
      <div className="mn-detail-top">
        {toolbar}
        <span className="mn-mono mn-subtle">{suggestion.id}</span>
        <span className="mn-badge">
          <span className="mn-dot" data-status="suggested" />
          Suggested
        </span>
      </div>
      <h2 className="mn-title">{suggestion.name}</h2>
      <div className="mn-scope">
        {crew.name} · {SOURCE_LABEL[suggestion.source]} · found in {suggestion.daysAgo === 0 ? "this morning's" : `the ${nightDate(suggestion.foundAt)}`} refresh
        {seen && `, seen again ${seen}`}
      </div>
    </>
  );

  const sections = (
    <>
      {/* A new `key` remounts it, which is what lets the changed numbers arrive (see the CSS). */}
      <div className="mn-suggest-arrive" key={arrive} data-animate={arrive ? '' : undefined}>
        <Stats directive={directive} />
      </div>
      <Evidence directive={directive} onOpenBreach={onOpenBreach} />
      <section className="mn-sec">
        <h3>
          When they came in {nightWords(suggestion)}
        </h3>
        <NightSwarm breaches={match.matched} />
      </section>
      <section className="mn-sec">
        <h3>
          Breaches it matched{' '}
          <span className="mn-subtle">
            {directive.related.length} of {match.matched.length}
          </span>
        </h3>
        <BreachList breaches={directive.related} wide={wide} onOpen={onOpenBreach} />
      </section>
    </>
  );

  const buttons = <SuggestionButtons onPetition={onPetition} onDismiss={onDismiss} />;

  if (!wide) {
    return (
      <div className="mn-detail-inner">
        <div className="mn-detail-scroll" data-floating>
          {header}
          {sections}
        </div>
        <div className="mn-actionbar">
          {!isUnseen(suggestion) && <span className="mn-subtle mn-actionbar-note">Moves to Unseen {movesWords(suggestion)}</span>}
          {tighten && (
            <button className="mn-btn mn-btn-ghost" onClick={tighten}>
              Tighten
            </button>
          )}
          {buttons}
        </div>
      </div>
    );
  }

  return (
    <div className="mn-detail-inner">
      <div className="mn-detail-scroll">
        <div className="mn-wide" data-mode="wide">
          <header className="mn-wide-head">{header}</header>
          <div className="mn-col">{sections}</div>
          <aside className="mn-rail" aria-label="Decision">
            <div className="mn-rail-card">
              <div className="mn-decide">
                <Impact directive={directive} />
                {!isUnseen(suggestion) && <p>With no decision, it moves to Unseen {movesWords(suggestion)}.</p>}
                <div className="mn-decide-actions">{buttons}</div>
                {tighten && safe !== undefined && (
                  <p className="mn-decide-note mn-suggest-risk">
                    <AlertTriangle size={13} />
                    <span>
                      It hides a breach that needed a person.{' '}
                      <button className="mn-link" onClick={tighten}>
                        Tighten to under {thresholdLabel(suggestion, safe)}
                      </button>
                    </span>
                  </p>
                )}
                {threshold !== suggested && (
                  <p className="mn-decide-foot" key={arrive} data-animate={arrive ? '' : undefined}>
                    Tightened from the suggested {thresholdLabel(suggestion, suggested)}.{' '}
                    <button className="mn-link" onClick={() => onThreshold(null)}>
                      Put it back
                    </button>
                  </p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

/** Petition and Dismiss. Also used on a breach opened from a suggestion. */
export function SuggestionButtons({ onPetition, onDismiss }: { onPetition: () => void; onDismiss: () => void }) {
  return (
    <>
      <button className="mn-btn" data-variant="primary" onClick={onPetition}>
        Petition
      </button>
      <button className="mn-btn" onClick={onDismiss}>
        Dismiss
      </button>
    </>
  );
}
