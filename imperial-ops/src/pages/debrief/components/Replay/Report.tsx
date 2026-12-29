/* The replay's report, the same for the current replay and for a historical extract's
 * aggregate, told in five chapters rather than one long page: the verdict, the sources it read,
 * what caught the dispatches, what to tune next, and the method. One chapter shows at a time, sized
 * to the screen; the dispatches sit beside it in the dock (Dispatches.tsx), so whatever a chapter
 * picks, the dispatches it counted are already in view.
 *
 * Before the first run lands, the chapter's own skeleton stands where it will. During a later run the
 * chapter keeps its figures, dimmed, and morphs to the new ones when it finishes. */

import type { ReactNode } from 'react';
import type { ChapterId } from '../../model/chapters';
import type { Expect } from '../../model/expect';
import type { Focus, Narrowing } from '../../model/narrow';
import type { Replay } from '../../model/replay';
import type { LifeKey } from '../../model/words';
import { CaughtBy, CaughtBySkeleton } from '../Chapters/CaughtBy';
import { ChapterNav } from '../Chapters/ChapterNav';
import { Method, MethodSkeleton } from '../Chapters/Method';
import { SourcesChapter, SourcesSkeleton } from '../Chapters/SourcesChapter';
import { TuneNext, TuneSkeleton } from '../Chapters/TuneNext';
import { VerdictChapter, VerdictSkeleton } from '../Chapters/Verdict';
import '../Chapters/chapters.css';

/** Each chapter's own, from beside it, so its shapes are where its content will be. */
function ChapterSkeleton({ chapter, expect }: { chapter: ChapterId; expect: Expect }) {
  switch (chapter) {
    case 'verdict':
      return <VerdictSkeleton expect={expect} />;
    case 'sources':
      return <SourcesSkeleton expect={expect} />;
    case 'caught':
      return <CaughtBySkeleton expect={expect} />;
    case 'tune':
      return <TuneSkeleton expect={expect} />;
    case 'method':
      return <MethodSkeleton expect={expect} />;
  }
}

export function Report({
  replay: r,
  stale,
  expect,
  narrowing,
  onFocus,
  onLife,
  onWeeks,
  chapter,
  onChapter,
  land,
}: {
  replay: Replay | null;
  stale: boolean;
  expect: Expect;
  narrowing: Narrowing;
  onFocus: (f: Focus | null) => void;
  onLife: (k: LifeKey | null) => void;
  onWeeks: (w: [number, number] | null) => void;
  chapter: ChapterId;
  onChapter: (c: ChapterId) => void;
  /** The first run just landed on a fresh load: its content draws itself in. */
  land: boolean;
}) {
  let body: ReactNode;
  if (!r) body = <ChapterSkeleton chapter={chapter} expect={expect} />;
  else if (chapter === 'verdict') body = <VerdictChapter r={r} focus={narrowing.focus} onFocus={onFocus} range={narrowing.weeks} onRange={onWeeks} />;
  else if (chapter === 'sources') body = <SourcesChapter r={r} life={narrowing.life} onLife={onLife} focus={narrowing.focus} onFocus={onFocus} />;
  else if (chapter === 'caught') body = <CaughtBy r={r} focus={narrowing.focus} onFocus={onFocus} />;
  else if (chapter === 'tune') body = <TuneNext r={r} focus={narrowing.focus} onFocus={onFocus} />;
  else body = <Method r={r} focus={narrowing.focus} onFocus={onFocus} />;

  return (
    <div className="ol-report" data-land={land || undefined} aria-busy={!r || stale}>
      <ChapterNav chapter={chapter} onChapter={onChapter} />
      <div className="ol-chapter ol-stale" key={chapter} data-sheen-stale={(r && stale) || undefined}>
        {body}
      </div>
    </div>
  );
}
