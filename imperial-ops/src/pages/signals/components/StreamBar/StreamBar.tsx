/* The bar that stays at the top: the pane toggles, whether the stream is live or rewound
 * (and to when), the preview switch, and pause. Until the stream answers, whether it's live and how
 * many directives are petitioned are shapes, and the switch and pause do nothing (the page sees to it). */

import { useEffect, useState, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import { Labels } from '../../../../components/Labels';
import { Word } from '../../../../components/Skeleton';
import './StreamBar.css';

const clockFace = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function StreamBar({
  toolbar,
  waiting,
  clock,
  playhead,
  preview,
  petitionedCount,
  onPreview,
  onLive,
  onPause,
}: {
  /** Buttons at the start of the bar (the sidebar and list toggles). */
  toolbar?: ReactNode;
  /** The stream hasn't answered yet. */
  waiting: boolean;
  clock: () => number;
  /** Where the stream is rewound to, or null when it's live. */
  playhead: number | null;
  preview: boolean;
  petitionedCount: number;
  onPreview: () => void;
  onLive: () => void;
  onPause: () => void;
}) {
  const live = playhead === null;
  return (
    <div className="al-top">
      {toolbar}
      {waiting ? (
        <div className="al-status" aria-hidden>
          <span className="mn-skel" data-shape="pill" style={{ width: 7, height: 7 }} />
          <span>
            <Word w={25} />
          </span>
          <span className="mn-mono">
            <Word w={58} />
          </span>
        </div>
      ) : (
        <div className="al-status" data-live={live || undefined} aria-live="off">
          <i aria-hidden />
          {live ? 'Live' : 'Rewound to'}
          <span className="mn-mono">{live ? <Ticking clock={clock} /> : clockFace(playhead)}</span>
        </div>
      )}

      <button
        className="al-switch"
        role="switch"
        aria-checked={preview}
        onClick={onPreview}
        disabled={!waiting && petitionedCount === 0}
        aria-disabled={waiting || undefined}
        data-tour="al-preview"
        title="See what the petitioned directives would hide  P"
      >
        <span className="al-switch-track" aria-hidden>
          <span />
        </span>
        Preview{' '}
        <span className="al-long">
          {waiting ? <Word w={8} /> : petitionedCount} petitioned {petitionedCount === 1 ? 'directive' : 'directives'}
        </span>
      </button>

      <button
        className="mn-btn"
        onClick={live ? onPause : onLive}
        aria-disabled={waiting || undefined}
        aria-label={live ? 'Pause' : 'Go live'}
        title={live ? 'Pause  Space' : 'Back to live  Space'}
      >
        {live ? <Pause size={13} /> : <Play size={13} />}
        <span className="al-long">
          <Labels show={live ? 'pause' : 'live'} labels={{ pause: 'Pause', live: 'Go live' }} />
        </span>
      </button>
    </div>
  );
}

/** The live clock. It ticks by itself, so the rest of the page doesn't re-render every second. */
function Ticking({ clock }: { clock: () => number }) {
  const [now, setNow] = useState(clock);
  useEffect(() => {
    const timer = setInterval(() => setNow(clock()), 500);
    return () => clearInterval(timer);
  }, [clock]);
  return clockFace(now);
}
