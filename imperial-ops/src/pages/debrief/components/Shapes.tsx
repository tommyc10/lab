/* What the debrief's skeletons are drawn with, beside the shared Word (components/Skeleton.tsx).
 * Both sit inside the real text element, so they take its type and its line height. */

import { Word } from '../../../components/Skeleton';
import './Shapes.css';

/** A shape as wide as these words would be. They're never shown or read out. A 0 stands for any
 *  digit, and is measured as a 6: about average, where a 0 is the widest. */
export const Like = ({ children }: { children: string }) => (
  <span className="mn-skel" data-shape="word">
    <span className="ol-like">{children.replace(/0/g, '6')}</span>
  </span>
);

/** An icon's box. */
export const Mark = ({ size }: { size: number }) => <span className="mn-skel" style={{ width: size, height: size }} />;

/** A shape for the pill these words would make, given the pill's own class. */
export const LikePill = ({ className, children }: { className: string; children: string }) => (
  <span className={`${className} mn-skel ol-like-pill`}>
    <span className="ol-like">{children}</span>
  </span>
);

/** Up to three lines of text to come, about `chars` long: as many lines as that much text needs at
 *  this width, the last one short. Each line takes what the ones before it had no room for. */
export const Lines = ({ chars }: { chars: number }) => (
  <>
    {[0, 1, 2].map((i) => (
      <Word key={i} w={`clamp(0px, ${(chars * 0.49).toFixed(1)}em - ${i * 100}%, 100%)`} />
    ))}
  </>
);
