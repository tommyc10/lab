/* What every page's skeleton is drawn with, beside the shapes themselves (mn-skel in
 * styles/ui.css, kept in step by hooks/useSheen). A skeleton lives beside the component it stands
 * in for, and is laid out by that component's own classes, so each shape is where its content
 * will land. */

import { Fragment } from 'react';

/** A word-sized shape: sits in the text's own line, so the line keeps its real height. */
export const Word = ({ w }: { w: number | string }) => <span className="mn-skel" data-shape="word" style={{ width: w }} />;

/** A sentence to come, as runs of words: they wrap where the pane is narrow, the way the real
 *  sentence will, so it takes as many lines. */
export const Words = ({ widths }: { widths: (number | string)[] }) =>
  widths.map((w, i) => (
    <Fragment key={i}>
      <Word w={w} />{' '}
    </Fragment>
  ));

/** A width for the `i`th shape in a list, somewhere from `min` to `max`. The same widths every
 *  time, so the shapes don't jump between loads. */
export const spread = (i: number, min: number, max: number) => min + (((i * 37 + 11) % 23) / 22) * (max - min);
