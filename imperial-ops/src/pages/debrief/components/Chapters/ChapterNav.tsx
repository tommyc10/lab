/* The report's index: five chapters, each with its key and the one figure it's about, so the
 * strip itself is a summary. It sticks to the top of the desk while a chapter scrolls. */

import type { CSSProperties } from 'react';
import { num, pct } from '../../../../lib/format';
import { CHAPTERS, type ChapterId } from '../../model/chapters';
import type { Expect } from '../../model/expect';
import type { Replay } from '../../model/replay';
import { Like } from '../Shapes';

/** The one that's no figure, so it's known before anything lands. */
const METHOD = 'How to read this';

function figure(id: ChapterId, r: Replay): string {
  const hand = r.population.closedByHand;
  switch (id) {
    case 'verdict':
      return hand ? `${pct(r.groups.unexplained / hand)} not explained` : 'Nothing closed by hand';
    case 'sources':
      return `${num(r.population.total)} dispatches, ${num(r.activeDirectives + r.refits)} sources`;
    case 'caught':
      return `${num(r.groups.explained)} explained`;
    case 'tune':
      return `${num(r.gaps.length)} gaps, ${num(r.hypothetical.length)} directives`;
    case 'method':
      return METHOD;
  }
}

/** Words as long as the figure's will be, for the width of its shape. */
const likeFigure = ({ digits }: Expect): Record<Exclude<ChapterId, 'method'>, string> => ({
  verdict: '00% not explained',
  sources: `${digits('total')} dispatches, 00 sources`,
  caught: `${digits('explained')} explained`,
  tune: '0 gaps, 00 directives',
});

export function ChapterNav({ chapter, onChapter, replay, expect }: { chapter: ChapterId; onChapter: (c: ChapterId) => void; replay: Replay | null; expect: Expect }) {
  const at = CHAPTERS.findIndex((c) => c.id === chapter);
  return (
    <nav className="ol-chnav" aria-label="Chapters" style={{ '--at': at, '--n': CHAPTERS.length } as CSSProperties}>
      <span className="ol-chnav-thumb" aria-hidden />
      {CHAPTERS.map((c) => (
        <button key={c.id} className="ol-chnav-item" aria-current={chapter === c.id ? 'true' : undefined} data-active={chapter === c.id || undefined} onClick={() => onChapter(c.id)}>
          <span className="ol-chnav-top">
            <kbd>{c.key}</kbd>
            <span className="ol-chnav-name">{c.name}</span>
          </span>
          <span className="ol-chnav-fig">{replay ? figure(c.id, replay) : c.id === 'method' ? METHOD : <Like>{likeFigure(expect)[c.id]}</Like>}</span>
        </button>
      ))}
    </nav>
  );
}
