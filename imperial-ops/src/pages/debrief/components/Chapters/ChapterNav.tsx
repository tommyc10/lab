/* The report's index: five chapters, as tabs. It sticks to the top of the desk while a chapter
 * scrolls. */

import { CHAPTERS, type ChapterId } from '../../model/chapters';

export function ChapterNav({ chapter, onChapter }: { chapter: ChapterId; onChapter: (c: ChapterId) => void }) {
  return (
    <nav className="mn-tabs ol-chnav" aria-label="Chapters">
      {CHAPTERS.map((c) => (
        <button key={c.id} className="mn-tab" aria-current={chapter === c.id ? 'true' : undefined} data-active={chapter === c.id || undefined} onClick={() => onChapter(c.id)}>
          {c.name}
        </button>
      ))}
    </nav>
  );
}
