/* The words on a button that changes what it says. Every label it can show is laid in the same
 * place and only one is visible, so the button is as wide as its longest from the start, and
 * nothing beside it moves when the words change. */

import type { ReactNode } from 'react';

export const Labels = <K extends string>({ show, labels }: { show: K; labels: Record<K, ReactNode> }) => (
  <span className="mn-labels">
    {(Object.keys(labels) as K[]).map((key) => (
      <span key={key} data-off={key !== show || undefined}>
        {labels[key]}
      </span>
    ))}
  </span>
);
