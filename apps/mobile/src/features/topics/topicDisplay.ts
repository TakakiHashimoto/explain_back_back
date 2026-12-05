import type { TopicStatus, TopicSummary } from './types';

export type TopicFilter = 'all' | 'weak' | 'mastered';

/** Chip label, chip style and filled retention segments (out of 3) for each status. */
export const STATUS_DISPLAY: Record<
  TopicStatus,
  { label: string; chip: 'danger' | 'warning' | 'success'; retention: 1 | 2 | 3 }
> = {
  misconception: { label: 'Misconception', chip: 'danger', retention: 1 },
  needs_review: { label: 'Needs review', chip: 'warning', retention: 2 },
  mastered: { label: 'Mastered', chip: 'success', retention: 3 },
};

/**
 * Keeps the topics that match the filter and contain the query (case-insensitive).
 * "Weak spots" are topics that still have unresolved gaps.
 */
export function filterTopics(topics: TopicSummary[], filter: TopicFilter, query: string) {
  const needle = query.trim().toLowerCase();
  return topics.filter(
    (topic) =>
      (filter === 'all' ||
        (filter === 'mastered' ? topic.status === 'mastered' : topic.status !== 'mastered')) &&
      topic.name.toLowerCase().includes(needle),
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** "Today", "Yesterday", "3 days ago", "2 weeks ago", then the date; counted in local calendar days. */
export function formatLastExplained(iso: string, now: Date = new Date()) {
  const then = new Date(iso);
  const startOf = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  // Rounding absorbs the 23- or 25-hour days around daylight saving changes.
  const days = Math.round((startOf(now) - startOf(then)) / DAY_MS);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
  }
  return then.toLocaleDateString();
}
