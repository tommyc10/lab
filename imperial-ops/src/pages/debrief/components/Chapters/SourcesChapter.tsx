/* Chapter two: what went in. The dispatches read, by what happened to them; the logic replayed
 * over them; and where the data ran out, so an unknown is never read as a miss. */

import type { ReactNode } from 'react';
import { num } from '../../../../lib/format';
import type { Focus } from '../../model/narrow';
import type { Expect } from '../../model/expect';
import type { Replay } from '../../model/replay';
import type { LifeKey } from '../../model/words';
import '../../../../components/Stats/Stats.css';
import { Panel } from '../Panel/Panel';
import { Population, PopulationSkeleton } from '../Replay/Bars';
import { Unknowns, UnknownsSkeleton, type ListPick } from '../Replay/Lists';
import { Like } from '../Shapes';

const asList = (f: Focus | null): ListPick | null => (f && (f.kind === 'source' || f.kind === 'gap' || f.kind === 'unknown') ? f : null);

const Stat = ({ value, label }: { value: ReactNode; label: string }) => (
  <div className="mn-stat">
    <dt>{label}</dt>
    <dd className="mn-stat-value">{value}</dd>
  </div>
);

const HandNote = ({ count }: { count: ReactNode }) => (
  <p className="ol-chip-note">
    Only the <b>{count}</b> closed by hand get a verdict.
  </p>
);

const Stats = ({ directives, refits, hypothetical }: Record<'directives' | 'refits' | 'hypothetical', ReactNode>) => (
  <dl className="mn-stats">
    <Stat value={directives} label="Active directives" />
    <Stat value={refits} label="Sanctioned refits" />
    <Stat value={hypothetical} label="Petitioned or inactive" />
  </dl>
);

export function SourcesChapter({ r, life, onLife, focus, onFocus }: { r: Replay; life: LifeKey | null; onLife: (k: LifeKey | null) => void; focus: Focus | null; onFocus: (f: Focus | null) => void }) {
  return (
    <div className="ol-ch ol-ch-sources">
      <Panel area="read" title="Dispatches read">
        <Population population={r.population} picked={life} onPick={onLife} />
        <HandNote count={num(r.population.closedByHand)} />
      </Panel>

      <Panel area="logic" title="Logic replayed">
        <Stats directives={num(r.activeDirectives)} refits={num(r.refits)} hypothetical={num(r.hypothetical.length)} />
      </Panel>

      <Panel area="ran-out" title="Where the data ran out">
        <Unknowns reasons={r.unknowns} total={r.groups.unknown} picked={asList(focus)} onPick={onFocus} />
      </Panel>
    </div>
  );
}

/** The three sections with everything but the figures. */
export function SourcesSkeleton({ expect }: { expect: Expect }) {
  return (
    <div className="ol-ch ol-ch-sources" inert>
      <Panel area="read" title="Dispatches read">
        <PopulationSkeleton {...expect} />
        <HandNote count={<Like>{expect.digits('closedByHand')}</Like>} />
      </Panel>
      <Panel area="logic" title="Logic replayed">
        <Stats directives={<Like>0</Like>} refits={<Like>0</Like>} hypothetical={<Like>{expect.hypothetical > 9 ? '00' : '0'}</Like>} />
      </Panel>
      <Panel area="ran-out" title="Where the data ran out">
        <UnknownsSkeleton {...expect} />
      </Panel>
    </div>
  );
}
