export type TopicStatus = "misconception" | "needs_review" | "mastered";

/**
 * Derives a topic's status from its knowledge gaps, across all of its explanations.
 * A gap is resolved when the latest attempt on its review question is correct.
 *
 * @param gapsResolved - One entry per gap: whether that gap is resolved.
 * @returns `mastered` when every gap is resolved (also when there are none),
 *   `misconception` when none is, `needs_review` otherwise.
 */
export function topicStatus(gapsResolved: boolean[]): TopicStatus {
  const resolved = gapsResolved.filter(Boolean).length;
  if (resolved === gapsResolved.length) return "mastered";
  if (resolved === 0) return "misconception";
  return "needs_review";
}
