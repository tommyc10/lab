import type { Page } from './data';

/** How a page is, with the part worth noticing in colour. */
export function Summary({ page }: { page: Page }) {
  return (
    <span className="hp-summary">
      {page.summary}
      {page.flag && <em> {page.flag}</em>}
    </span>
  );
}
