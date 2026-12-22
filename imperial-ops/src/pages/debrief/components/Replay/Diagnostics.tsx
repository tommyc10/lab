/* How far a historical extract can be trusted: what the dispatch store gave it, when the change
 * calendar was missing, which fields its directives read and how often they were recorded, and
 * what has moved since it ran. Its own view, beside the extract's aggregate. */

import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { Word, spread } from '../../../../components/Skeleton';
import { num, pct } from '../../../../lib/format';
import type { Expect } from '../../model/expect';
import type { Diagnostics as D } from '../../model/extract';
import type { UnknownReason } from '../../model/replay';
import { Panel } from '../Panel/Panel';
import { Like, LikePill, Lines, Mark } from '../Shapes';
import { Unknowns, UnknownsSkeleton, type ListPick } from './Lists';

const day = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const STATUS: Record<string, string> = { active: 'Active', petitioned: 'Petitioned', inactive: 'Inactive' };

const FUNNEL = ['Rows read from the dispatch store', 'Dropped as duplicates', 'Dropped with no device to match on', 'Kept and replayed'];

const Ends = ({ from, to }: { from: number; to: number }) => (
  <div className="ol-cal-ends" aria-hidden>
    <span>{day(from)}</span>
    <span>{day(to - 1)}</span>
  </div>
);
const NoGaps = () => <p className="ol-diag-ok">The calendar was there for the whole extract.</p>;
const NoFields = () => <p className="ol-empty">Every directive here reads fields the dispatch store has always kept.</p>;
const NoChanges = () => <p className="ol-empty">Nothing it replayed has changed since.</p>;

/** Picking an unknown here opens the aggregate narrowed to it. */
export function Diagnostics({ d, from, to, unknowns, unknownTotal, onPick }: { d: D; from: number; to: number; unknowns: UnknownReason[]; unknownTotal: number; onPick: (p: ListPick | null) => void }) {
  const span = to - from;
  const steps = [
    { key: 'read', label: FUNNEL[0], value: d.rows.read },
    { key: 'dup', label: FUNNEL[1], value: -d.rows.duplicates },
    { key: 'noci', label: FUNNEL[2], value: -d.rows.noDevice },
    { key: 'kept', label: FUNNEL[3], value: d.rows.kept },
  ];

  return (
    <div className="ol-rgrid" data-view="diagnostics">
      <Panel area="rows" index={0} title="What the dispatch store gave it" meta={`${num(d.rows.kept)} kept of ${num(d.rows.read)}`}>
        <ol className="ol-funnel">
          {steps.map((s, i) => (
            <li key={s.key} className="ol-fade" data-kind={s.value < 0 ? 'drop' : s.key} style={{ '--i': i } as CSSProperties}>
              <span className="ol-funnel-bar" aria-hidden>
                <i style={{ transform: `scaleX(${Math.abs(s.value) / d.rows.read})` }} />
              </span>
              <span className="ol-funnel-label">{s.label}</span>
              <b>{s.value < 0 ? `−${num(-s.value)}` : num(s.value)}</b>
            </li>
          ))}
        </ol>
      </Panel>

      <Panel area="calendar" index={1} title="Change calendar" meta={`There for ${pct(d.calendarShare)} of the extract`}>
        <div className="ol-cal-strip ol-wipe" role="img" aria-label={`Change calendar coverage from ${day(from)} to ${day(to - 1)}`}>
          {d.gaps.map((g) => (
            <i
              key={`${g.systemId}:${g.from}`}
              data-scope={g.systemId === 'all' ? 'all' : 'one'}
              style={{ left: `${((g.from - from) / span) * 100}%`, width: `${Math.max(0.6, ((g.to - g.from) / span) * 100)}%` } as CSSProperties}
            />
          ))}
        </div>
        <Ends from={from} to={to} />
        {d.gaps.length === 0 ? (
          <NoGaps />
        ) : (
          <ul className="ol-diag-list">
            {d.gaps.map((g) => (
              <li key={`${g.systemId}:${g.from}`}>
                <b>
                  {day(g.from)} to {day(g.to - 1)}
                </b>
                <span>
                  {g.systemId === 'all' ? 'Every system. ' : 'One system. '}
                  {g.why}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel area="fields" index={2} title="Fields the directives read" meta="Recorded on the dispatches each directive checks">
        {d.fields.length === 0 ? (
          <NoFields />
        ) : (
          <ul className="ol-fields">
            {d.fields.map((f, i) => {
              const share = f.read ? f.recorded / f.read : 1;
              return (
                <li key={f.directiveId} className="ol-fade" style={{ '--i': i } as CSSProperties}>
                  <div className="ol-field-head">
                    <code>{f.field}</code>
                    <b data-low={share < 0.9 || undefined}>{pct(share)}</b>
                  </div>
                  <span className="ol-meter" aria-hidden>
                    <i style={{ transform: `scaleX(${share})` }} />
                  </span>
                  <p>
                    <code>{f.directiveId}</code> reads it on {num(f.read)} {f.read === 1 ? 'dispatch' : 'dispatches'}. Recorded from {day(f.since)}, so {num(f.read - f.recorded)} couldn’t be evaluated.
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel area="since" index={3} title="Changed since it ran" meta="The extract keeps them as they were">
        {d.changed.length === 0 && d.newRefits.length === 0 ? (
          <NoChanges />
        ) : (
          <ul className="ol-diag-list">
            {d.changed.map((c) => (
              <li key={c.id}>
                <b>
                  <code>{c.id}</code>
                </b>
                <span className="ol-since">
                  <span className="mn-truncate">{c.name}</span>
                  <span className="ol-since-move">
                    <span className="ol-status" data-status={c.then}>
                      {STATUS[c.then]}
                    </span>
                    <ArrowRight size={12} aria-label="now" />
                    <span className="ol-status" data-status={c.now}>
                      {STATUS[c.now]}
                    </span>
                  </span>
                </span>
              </li>
            ))}
            {d.newRefits.map((w) => (
              <li key={w.id}>
                <b>
                  <code>{w.id}</code>
                </b>
                <span>{w.name}: sanctioned since, so the extract doesn’t know it.</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel area="unknowns" index={4} title="Unknowns in this extract" meta={`${num(unknownTotal)} couldn’t be checked`}>
        <Unknowns reasons={unknowns} total={unknownTotal} picked={null} onPick={onPick} />
      </Panel>
    </div>
  );
}

/** The five cards before the extract opens. Its own record says how many gaps, fields and changes
 *  it has, so each list is as long as it'll be; what it read, and how much of it, is still to come. */
export function DiagnosticsSkeleton({ expect, gaps, fields, changed, newRefits }: { expect: Expect } & Record<'gaps' | 'fields' | 'changed' | 'newRefits', number>) {
  const total = expect.digits('total');
  return (
    <div className="ol-rgrid" data-view="diagnostics" inert>
      <Panel
        area="rows"
        index={0}
        title="What the dispatch store gave it"
        meta={
          <>
            <Like>{total}</Like> kept of <Like>{total}</Like>
          </>
        }
      >
        <ol className="ol-funnel">
          {FUNNEL.map((label, i) => (
            <li key={label}>
              <span className="mn-skel ol-funnel-bar" />
              <span className="ol-funnel-label">{label}</span>
              <b>
                <Like>{i === 1 || i === 2 ? '−00' : total}</Like>
              </b>
            </li>
          ))}
        </ol>
      </Panel>

      <Panel
        area="calendar"
        index={1}
        title="Change calendar"
        meta={
          <>
            There for <Like>00%</Like> of the extract
          </>
        }
      >
        <span className="mn-skel ol-cal-strip" />
        <Ends from={expect.scope.from} to={expect.scope.to} />
        {gaps === 0 ? (
          <NoGaps />
        ) : (
          <ul className="ol-diag-list">
            {Array.from({ length: gaps }, (_, i) => (
              <li key={i}>
                <b>
                  <Like>00 Jul to 00 Jul</Like>
                </b>
                <span>
                  <Lines chars={60} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel area="fields" index={2} title="Fields the directives read" meta="Recorded on the dispatches each directive checks">
        {fields === 0 ? (
          <NoFields />
        ) : (
          <ul className="ol-fields">
            {Array.from({ length: fields }, (_, i) => (
              <li key={i}>
                <div className="ol-field-head">
                  <code>
                    <Word w={`${Math.round(spread(i, 22, 28))}ch`} />
                  </code>
                  <b>
                    <Like>00%</Like>
                  </b>
                </div>
                <span className="mn-skel ol-meter" />
                <p>
                  <Lines chars={88} />
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel area="since" index={3} title="Changed since it ran" meta="The extract keeps them as they were">
        {changed + newRefits === 0 ? (
          <NoChanges />
        ) : (
          <ul className="ol-diag-list">
            {Array.from({ length: changed + newRefits }, (_, i) => (
              <li key={i}>
                <b>
                  <code>
                    <Like>DIR-0000</Like>
                  </code>
                </b>
                {i < changed ? (
                  <span className="ol-since">
                    <span className="mn-truncate">
                      <Word w={`${spread(i, 20, 24)}em`} />
                    </span>
                    <span className="ol-since-move">
                      <LikePill className="ol-status">Petitioned</LikePill>
                      <Mark size={12} />
                      <LikePill className="ol-status">Active</LikePill>
                    </span>
                  </span>
                ) : (
                  <span>
                    <Lines chars={68} />
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        area="unknowns"
        index={4}
        title="Unknowns in this extract"
        meta={
          <>
            <Like>{expect.digits('unknown')}</Like> couldn’t be checked
          </>
        }
      >
        <UnknownsSkeleton {...expect} />
      </Panel>
    </div>
  );
}
