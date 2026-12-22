/* A sentence on its way, as runs of words: they wrap where the pane is narrow, the way the real
 * sentence will, so it takes as many lines. Used by the refits page's skeletons. */

import { Fragment } from 'react';
import { Word } from '../../../components/Skeleton';

export const Words = ({ widths }: { widths: number[] }) =>
  widths.map((w, i) => (
    <Fragment key={i}>
      <Word w={w} />{' '}
    </Fragment>
  ));
