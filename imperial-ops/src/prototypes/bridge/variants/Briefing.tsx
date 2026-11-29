/* Briefing: the hour as a watch report. One column of words, everything waiting listed in
 * full, and each crew as a line in a quiet table. No picture at all. */

import { num } from '../../../lib/format';
import { clockFace, dayFace, plural, TONE_COLOR } from '../../../pages/bridge/model/station';
import { CURRENT_USER } from '../../../pages/directives/data/mockData';
import { firstOf, greeting, crewTag, queueSentence, useCursor, type VariantProps } from '../shared';

export function Briefing({ data }: VariantProps) {
  const { counts, queue, crews, now } = data;
  const { index, setAt } = useCursor(queue);
  const busiest = crews[0];

  return (
    <div className="pv-scroll">
      <article className="pv-brief pv-arrive">
        <header>
          <p className="pv-meta">
            {dayFace(now)} <span className="mn-mono">{clockFace(now)}</span>
          </p>
          <h1 className="pv-title">{greeting(now, CURRENT_USER)}</h1>
        </header>

        <p className="pv-lead">
          <b>{num(counts.hailed)}</b> {counts.hailed === 1 ? 'signal' : 'signals'} reached an officer in the last hour, out of <b>{num(counts.total)}</b>. Directives hid{' '}
          <b>{num(counts.hidden)}</b>, and <b>{num(counts.folded)}</b> joined breaches that were already open.
          {busiest && busiest.hailed > 0 && (
            <>
              {' '}
              <b>{busiest.crew.name}</b> sent the most, with {plural(busiest.hailed, 'hail')}.
            </>
          )}
        </p>

        <section>
          <h2 className="pv-section">Waiting on you</h2>
          <p className="pv-sub">{queueSentence(queue)}</p>
          <ol className="pv-brief-queue">
            {queue.map((need, i) => (
              <li key={need.key}>
                <a className="pv-row" href={need.href} data-selected={i === index || undefined} onMouseEnter={() => setAt(i)}>
                  <span className="pv-brief-n mn-mono">{String(i + 1).padStart(2, '0')}</span>
                  <i className="pv-dot" style={{ background: TONE_COLOR[need.tone] }} aria-hidden />
                  <span className="pv-row-main">
                    <span className="pv-row-title">
                      {need.title} <span className="pv-kind">{need.kind}</span>
                    </span>
                    <span className="pv-row-why">{need.why}</span>
                  </span>
                  {i === index && <kbd>↵</kbd>}
                </a>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="pv-section">Every crew this hour</h2>
          <table className="pv-table">
            <thead>
              <tr>
                <th>Crew</th>
                <th>Pages</th>
                <th>Signals</th>
                <th>Hidden</th>
                <th>Waiting</th>
              </tr>
            </thead>
            <tbody>
              {crews.map((g) => {
                const tag = crewTag(g);
                const first = firstOf(queue, g.crew.id);
                return (
                  <tr key={g.crew.id} data-quiet={g.hailed === 0 || undefined} onClick={() => first >= 0 && setAt(first)}>
                    <td>
                      <span className="pv-table-name">{g.crew.name}</span> <span className="pv-kind">{g.crew.unit}</span>
                    </td>
                    <td>{num(g.hailed)}</td>
                    <td>{num(g.total)}</td>
                    <td>{num(g.hidden)}</td>
                    <td className="pv-table-tag">
                      {tag.tone && <i className="pv-dot" style={{ background: TONE_COLOR[tag.tone] }} aria-hidden />}
                      {tag.label}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <footer className="pv-keys">
          <span>
            <kbd>J</kbd> <kbd>K</kbd> Next thing
          </span>
          <span>
            <kbd>↵</kbd> Open it
          </span>
        </footer>
      </article>
    </div>
  );
}
