/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';

import { filterTopics, formatLastExplained } from './topicDisplay';
import type { TopicSummary } from './types';

const topic = (name: string, status: TopicSummary['status']): TopicSummary => ({
  id: name,
  name,
  lastExplainedAt: '2026-12-01T00:00:00.000Z',
  status,
});
const topics = [
  topic('React useEffect', 'misconception'),
  topic('Photosynthesis', 'needs_review'),
  topic('TCP handshake', 'mastered'),
];

describe('filterTopics', () => {
  test('weak spots are every topic that is not mastered', () => {
    expect(filterTopics(topics, 'weak', '').map((t) => t.name)).toEqual([
      'React useEffect',
      'Photosynthesis',
    ]);
  });

  test('mastered keeps only mastered topics', () => {
    expect(filterTopics(topics, 'mastered', '').map((t) => t.name)).toEqual(['TCP handshake']);
  });

  test('search is case-insensitive, ignores surrounding spaces and combines with the filter', () => {
    expect(filterTopics(topics, 'all', '  react ').map((t) => t.name)).toEqual(['React useEffect']);
    expect(filterTopics(topics, 'mastered', 'react')).toEqual([]);
  });
});

describe('formatLastExplained', () => {
  const now = new Date(2026, 11, 4, 9, 0); // 2026-12-04 09:00 local time
  const daysAgo = (days: number, hour = 23) =>
    new Date(2026, 11, 4 - days, hour, 0).toISOString();

  test('counts calendar days, not 24-hour periods', () => {
    expect(formatLastExplained(daysAgo(0, 1), now)).toBe('Today');
    // 10 hours before `now`, but on the previous day.
    expect(formatLastExplained(daysAgo(1), now)).toBe('Yesterday');
  });

  test('uses days, then weeks', () => {
    expect(formatLastExplained(daysAgo(2), now)).toBe('2 days ago');
    expect(formatLastExplained(daysAgo(7), now)).toBe('1 week ago');
    expect(formatLastExplained(daysAgo(20), now)).toBe('2 weeks ago');
  });
});
