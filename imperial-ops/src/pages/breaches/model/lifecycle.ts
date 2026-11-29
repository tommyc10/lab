/* The words the UI shows, and how it says lengths of time. */

import type { End, EndFilter, Lifecycle, StationId } from './types';

/** The checkpoints, in the order every breach meets them. */
export const STATIONS: StationId[] = ['raised', 'refits', 'directives', 'duplicates', 'enrichment', 'delivered'];

export const STATION_LABEL: Record<StationId, string> = {
  raised: 'Raised',
  refits: 'Refits',
  directives: 'Directives',
  duplicates: 'Duplicates',
  enrichment: 'Enrichment',
  delivered: 'Delivered',
};

/** What each checkpoint asks. */
export const STATION_ASKS: Record<StationId, string> = {
  raised: 'A sensor saw something and opened a breach.',
  refits: 'Was it raised during planned work on the same thing?',
  directives: 'Does an active directive say this is chatter?',
  duplicates: 'Is the same fault already open?',
  enrichment: 'Not chatter: the Imperial Ops crew adds what the owner will need.',
  delivered: 'Handed to the crew that owns it.',
};

/** How many checkpoints a breach reaches, by how it ended: held at the refit is two
 *  (raised, refits), delivered is all six. The list row knows the ending before the journey
 *  arrives, so the waiting page can draw as many sections as will land. */
export const REACHED: Record<End, number> = { held: 2, silenced: 3, folded: 4, chatter: 5, enriching: 5, delivered: 6 };

export const END_LABEL: Record<End, string> = {
  held: 'Held by a refit',
  silenced: 'Silenced',
  folded: 'Folded into another',
  chatter: 'Cleared as chatter',
  enriching: 'Being enriched',
  delivered: 'Enriched and delivered',
};

export const END_SHORT: Record<End, string> = {
  held: 'Held',
  silenced: 'Silenced',
  folded: 'Folded',
  chatter: 'Chatter',
  enriching: 'Enriching',
  delivered: 'Delivered',
};

export const END_TABS: { key: EndFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'silenced', label: 'Silenced' },
  { key: 'enriched', label: 'Enriched' },
  { key: 'other', label: 'Other' },
];

export const inFilter = (l: Lifecycle, filter: EndFilter) =>
  filter === 'all' ||
  (filter === 'silenced' ? l.end === 'silenced' : filter === 'enriched' ? l.end === 'delivered' || l.end === 'enriching' : ['held', 'folded', 'chatter'].includes(l.end));

/** A length of time → "0.4s", "12s", "3m 12s", "2h 5m" */
export function took(ms: number) {
  if (ms < 1000) return `${(ms / 1000).toFixed(1)}s`;
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return seconds % 60 ? `${minutes}m ${seconds % 60}s` : `${minutes}m`;
  return minutes % 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${Math.floor(minutes / 60)}h`;
}

export const clockFace = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export const dayAndTime = (ms: number) =>
  `${new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
