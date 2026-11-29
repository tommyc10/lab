/* The sidebar's shortcuts to the crews you pinned, on every page. The full list of crews is
 * the picker beside the Directives page's title (CrewPicker); the sidebar only holds the few you
 * chose. On the Directives page a pin filters the list in place; anywhere else it opens the Directives
 * page already filtered (#/directives?crew=…). */

import { navigate } from '../../lib/route';
import { pinParam, samePin, usePinnedCrews, type Pin } from '../../pages/directives/hooks/usePinnedCrews';
import { useDirectivesStore } from '../../pages/directives/hooks/useDirectivesStore';
import { crewCounts, type GroupBy } from '../../pages/directives/model/browse';
import './PinnedCrews.css';

export function PinnedCrews({
  activePin,
  onPin,
  hint,
}: {
  /** The crew the page is filtered to, if it's one of the pins. */
  activePin?: Pin | null;
  /** The Directives page filters itself; without this, a pin opens the Directives page. */
  onPin?: (pin: Pin) => void;
  /** Say how to pin when there are none (on the Directives page, where the picker is). */
  hint?: boolean;
}) {
  const directives = useDirectivesStore((s) => s.directives);
  const [pins] = usePinnedCrews();
  if (!pins.length && !hint) return null;

  const counts = { crew: crewCounts(directives, 'crew'), division: crewCounts(directives, 'division') };
  const find = (by: GroupBy, id: string) => counts[by].find((c) => c.crew.id === id);
  const pick = (pin: Pin) => (onPin ? onPin(pin) : navigate(`#/directives?crew=${pinParam(pin)}`));

  return (
    <section className="mn-nav-section" aria-labelledby="mn-nav-pinned">
      <div className="mn-nav-label" id="mn-nav-pinned">
        Pinned
      </div>
      {pins.length === 0 && <div className="mn-pins-empty">Pin a crew from the filter beside “Directives” to keep it here.</div>}
      <div className="mn-crews">
        {pins.map((pin) => {
          const row = find(pin.by, pin.id);
          if (!row) return null; // a pinned crew that no longer exists
          return (
            <button
              key={`${pin.by}:${pin.id}`}
              className="mn-crew"
              data-active={(activePin && samePin(activePin, pin)) || undefined}
              title={`${row.crew.name}: ${row.total} directives${row.petitioned ? `, ${row.petitioned} waiting` : ''}`}
              onClick={() => pick(pin)}
            >
              <span className="mn-truncate">{row.crew.name}</span>
              {row.petitioned > 0 && <span className="mn-dot" data-status="petitioned" aria-label={`${row.petitioned} waiting`} />}
              <span className="mn-count">{row.total}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
