/* The selected directive. Each section is built once, then arranged by the pane's width:
 *   narrow: one column, with a floating action bar at the bottom
 *   wide:   content, plus a decision rail on the right
 *   ultra:  two content columns (the full breach list gets its own), plus the rail */

import { useEffect, useRef, type ReactNode } from 'react';
import { WaveSwap, type WaveRun } from '../../../../components/Wave/WaveSwap';
import { Clock, ShieldCheck } from 'lucide-react';
import { NOW } from '../../../../lib/clock';
import { crewById } from '../../data/mockData';
import type { Decision } from '../../hooks/useDecision';
import type { PaneMode } from '../../hooks/usePaneMode';
import { SOURCE_LABEL, dotStatus, statusLabel } from '../../model/labels';
import { phaseOf, rangeOf, when } from '../../model/window';
import type { RelatedBreach, Directive, DirectiveAction } from '../../model/types';
import { ActionButtons } from '../common/ActionButtons';
import { WeeklyBars } from '../common/WeeklyBars';
import { Composer } from '../Composer/Composer';
import { BreachBrowser } from '../Breaches/BreachBrowser';
import { RelatedBreaches } from '../Breaches/RelatedBreaches';
import { AlsoInCrew } from './AlsoInCrew';
import { DecisionCard, type Landed } from './DecisionCard';
import { Evidence } from './Evidence';
import { History } from './History';
import { ImpactCard } from './ImpactCard';
import { FlagBadge, FlagButton, ChatterNote } from './ChatterNote';
import { Stats } from './Stats';
import './DirectiveDetail.css';

export function DirectiveDetail({
  directive,
  directives,
  mode,
  decision,
  composerVia,
  decided,
  toolbar,
  flagging,
  onFlag,
  onSaveFlag,
  onRemoveFlag,
  onAction,
  onSelect,
  onViewBreaches,
  onOpenBreach,
}: {
  directive: Directive;
  directives: Directive[];
  mode: PaneMode;
  decision: Decision;
  composerVia: 'key' | 'pointer';
  /** A decision just made on this directive: in the wide rail, a wave carries the form into the
   *  card, which then says what was done (WaveSwap). */
  decided: (Landed & { run: WaveRun }) | null;
  /** Buttons at the start of the header row (the sidebar and list toggles). */
  toolbar?: ReactNode;
  /** The not-chatter note is being written or changed. */
  flagging: boolean;
  onFlag: (open: boolean) => void;
  onSaveFlag: (note: string) => void;
  onRemoveFlag: () => void;
  onAction: (action: DirectiveAction) => void;
  onSelect: (id: string) => void;
  onViewBreaches: () => void;
  onOpenBreach: (breach: RelatedBreach) => void;
}) {
  const crew = crewById(directive.crewId);
  const wide = mode !== 'narrow';
  const composing = decision.target?.directive.id === directive.id ? decision.target : null;
  const phase = phaseOf(directive);

  // Saving, cancelling or removing the note takes away what had focus: keep the keyboard on the
  // note, or on the button that writes one, rather than back at the top of the page.
  const noteWas = useRef({ id: directive.id, flagging, flagged: !!directive.flag });
  useEffect(() => {
    const was = noteWas.current;
    noteWas.current = { id: directive.id, flagging, flagged: !!directive.flag };
    const ended = was.id === directive.id && ((was.flagging && !flagging) || (was.flagged && !directive.flag));
    if (ended && document.activeElement === document.body)
      document.querySelector<HTMLElement>('.mn-detail .mn-note[tabindex], .mn-detail .mn-flag-btn')?.focus();
  }, [directive.id, flagging, directive.flag]);

  const header = (
    <>
      <div className="mn-detail-top">
        {toolbar}
        <span className="mn-mono mn-subtle">{directive.id}</span>
        <span className="mn-badge" data-status={directive.status}>
          <span className="mn-dot" data-status={dotStatus(directive)} />
          {statusLabel(directive)}
        </span>
        {phase && (
          <span className="mn-badge mn-window-badge">
            <Clock size={12} aria-hidden />
            {phase === 'running' ? `Until ${when(directive.window!.end, NOW)}` : rangeOf(directive.window!, NOW)}
          </span>
        )}
        {directive.flag && <FlagBadge />}
        {!directive.flag && !flagging && <FlagButton onClick={() => onFlag(true)} />}
      </div>
      <h2 className="mn-title">{directive.name}</h2>
      <div className="mn-scope">
        <ShieldCheck size={14} />
        Scoped to <strong>{crew.name}</strong>
        <span className="mn-subtle">· {crew.unit}</span>
        <span className="mn-sep" />
        {directive.source === 'officer' ? directive.sourceDetail : `${SOURCE_LABEL[directive.source]} · ${directive.sourceDetail.split(' ').pop()}`}
      </div>
    </>
  );

  const volume = (
    <section className="mn-sec">
      <h3>
        Matched breaches per week <span className="mn-subtle">{directive.breachCount} total</span>
      </h3>
      <WeeklyBars data={directive.evidence.weekly} height={mode === 'ultra' ? 120 : 72} />
    </section>
  );

  // With room to spare (ultra), show every breach inline instead of a sample behind "View all".
  const breaches =
    mode === 'ultra' ? (
      <section className="mn-sec">
        <h3>
          Matched breaches <span className="mn-subtle">{directive.breachCount}</span>
        </h3>
        <BreachBrowser key={directive.id} directive={directive} wide={false} pageSize={15} onOpen={onOpenBreach} />
      </section>
    ) : (
      <section className="mn-sec">
        <h3>
          Related breaches
          <button className="mn-link" onClick={onViewBreaches}>
            View all {directive.breachCount}
          </button>
        </h3>
        <RelatedBreaches key={directive.id} directive={directive} wide={wide} onOpen={onOpenBreach} />
      </section>
    );

  const note = <ChatterNote directive={directive} editing={flagging} onEdit={onFlag} onSave={onSaveFlag} onRemove={onRemoveFlag} />;

  // `key` gives each directive-and-action its own fresh form.
  const composer = composing && (
    <Composer
      key={`${directive.id}-${composing.action}`}
      directive={directive}
      action={composing.action}
      decision={decision}
      via={composerVia}
      docked={wide}
    />
  );

  if (!wide) {
    return (
      <div className="mn-detail-inner">
        <div className="mn-detail-scroll" data-floating>
          {header}
          {note}
          <Stats directive={directive} />
          <Evidence directive={directive} onOpenBreach={onOpenBreach} />
          {volume}
          {breaches}
          <History directive={directive} />
        </div>
        {composer || (
          <div className="mn-actionbar" data-tour="decision">
            <span className="mn-subtle mn-actionbar-note">Every change needs a written reason</span>
            <ActionButtons directive={directive} onAction={onAction} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mn-detail-inner">
      <div className="mn-detail-scroll">
        <div className="mn-wide" data-mode={mode}>
          <header className="mn-wide-head">{header}</header>
          {mode === 'ultra' ? (
            <>
              <div className="mn-col">
                <Stats directive={directive} />
                <Evidence directive={directive} onOpenBreach={onOpenBreach} />
                {volume}
              </div>
              <div className="mn-col">{breaches}</div>
            </>
          ) : (
            <div className="mn-col">
              <Stats directive={directive} />
              <Evidence directive={directive} onOpenBreach={onOpenBreach} />
              {volume}
              {breaches}
            </div>
          )}
          <aside className="mn-rail" aria-label="Decision">
            <WaveSwap className="mn-rail-card" data-tour="decision" run={decided?.run ?? null}>
              {composer || <DecisionCard directive={directive} landed={decided} onAction={onAction} />}
            </WaveSwap>
            {note}
            <ImpactCard directive={directive} />
            <History directive={directive} />
            <AlsoInCrew directive={directive} directives={directives} onSelect={onSelect} />
          </aside>
        </div>
      </div>
    </div>
  );
}
