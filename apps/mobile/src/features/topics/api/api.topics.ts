import { apiFetch, type GetToken } from '@/lib/api-fetch';
import type { TopicSummary } from '../types';

/** The user's topics, most recently explained first. */
export async function getTopics(getToken: GetToken): Promise<TopicSummary[]> {
  const body = await apiFetch<{ data: TopicSummary[] }>('/api/v1/topics', getToken);
  return body.data;
}
