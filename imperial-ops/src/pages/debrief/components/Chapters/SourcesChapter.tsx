/* Chapter two: what went in. The dispatches read, by what happened to them; the logic replayed
 * over them; and where the data ran out, so an unknown is never read as a miss. */

import { CalendarClock, CircleDashed, Filter } from 'lucide-react';
import type { ReactNode } from 'react';
import { num } from '../../../../lib/format';
import { systemName } from '../../data/mockData';
import { dayMonth } from '../../model/labels';
import type { Focus } from '../../model/narrow';
import type { Expect } from '../../model/expect';
import { lastDay, type Replay, type ReplayScope } from '../../model/replay';
import type { LifeKey } from '../../model/words';
import { Panel } from '../Panel/Panel';
import { Population, PopulationSkeleton } from '../Replay/Bars';
import { Unknowns, UnknownsSkeleton, type ListPick } from '../Replay/Lists';
import { Like } from '../Shapes';

const asList = (f: Focus | null): ListPick | null => (f && (f.kind === 'source' || f.kind === 'gap' || f.kind === 'unknown') ? f : null);

const covers = (s: ReplayScope) => `${dayMonth(s.from)} to ${dayMonth(lastDay(s.to))}, ${s.systemId === 'all' ? 'every system' : systemName(s.systemId)}`;

function Stat({ icon, value, label, note }: { icon: ReactNode; value: ReactNode; label: string; note: string }) {
  return (
    <div className="ol-stat">
      <span className="ol-stat-icon" aria-hidden>
        {icon}
      </span>
      <b>{value}</b>
      <span className="ol-stat-label">{label}</span>
      <small>{note}</small>
    </div>
  );
}

const HandNote = ({ count }: { count: ReactNode }) => (
  <p className="ol-chip-note">
    <span className="ol-chip">Only these get a verdict</span>
    the <b>{count}</b> closed by hand. Closed is an outcome, not proof it was chatter.
  </p>
);

const Stats = ({ directives, refits, hypothetical }: Record<'directives' | 'refits' | 'hypothetical', ReactNode>) => (
  <div className="ol-stats">
    <Stat icon={<Filter size={14} />} value={directives} label="Active directives" note="Running today" />
    <Stat icon={<CalendarClock size={14} />} value={refits} label="Sanctioned refits" note="Every time each ran" />
    <Stat icon={<CircleDashed size={14} />} value={hypothetical} label="Petitioned or inactive" note="Replayed apart, as hypotheses" />
  </div>
);

export function SourcesChapter({ r, life, onLife, focus, onFocus, basis }: { r: Replay; life: LifeKey | null; onLife: (k: LifeKey | null) => void; focus: Focus | null; onFocus: (f: Focus | null) => void; basis: string }) {
  return (
    <div className="ol-ch ol-ch-sources">
      <Panel area="read" title="Dispatches read" meta={covers(r.scope)}>
        <Population population={r.population} picked={life} onPick={onLife} />
        <HandNote count={num(r.population.closedByHand)} />
      </Panel>

      <Panel area="logic" title="Logic replayed" meta={basis}>
        <Stats directives={num(r.activeDirectives)} refits={num(r.refits)} hypothetical={num(r.hypothetical.length)} />
      </Panel>

      <Panel area="ran-out" title="Where the data ran out" meta={`${num(r.groups.unknown)} couldn’t be checked`}>
        <Unknowns reasons={r.unknowns} total={r.groups.unknown} picked={asList(focus)} onPick={onFocus} />
      </Panel>
    </div>
  );
}

/** The three cards with everything but the figures. */
export function SourcesSkeleton({ expect, basis }: { expect: Expect; basis: string }) {
  return (
    <div className="ol-ch ol-ch-sources" inert>
      <Panel area="read" title="Dispatches read" meta={covers(expect.scope)}>
        <PopulationSkeleton {...expect} />
        <HandNote count={<Like>{expect.digits('closedByHand')}</Like>} />
      </Panel>
      <Panel area="logic" title="Logic replayed" meta={basis}>
        <Stats directives={<Like>0</Like>} refits={<Like>0</Like>} hypothetical={<Like>{expect.hypothetical > 9 ? '00' : '0'}</Like>} />
      </Panel>
      <Panel
        area="ran-out"
        title="Where the data ran out"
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
