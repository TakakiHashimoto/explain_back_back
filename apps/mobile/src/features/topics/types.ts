/** Status of a topic, derived on the server from its knowledge gaps and review answers. */
export type TopicStatus = 'misconception' | 'needs_review' | 'mastered';

/** One row of `GET /api/v1/topics`. */
export type TopicSummary = {
  id: string;
  name: string;
  /** ISO 8601 time of the latest explanation. */
  lastExplainedAt: string;
  status: TopicStatus;
};
