import type { Transcription } from "openai/resources/audio/transcriptions.js";
import type { ResponseUsage } from "openai/resources/responses/responses.js";

export type AiFeature =
  | "transcription"
  | "explanation_analysis"
  | "review_question_generation"
  | "review_answer_evaluation";

type AiUsage = ResponseUsage | Transcription["usage"];

/**
 * Prints one JSON line with the tokens an OpenAI call used, so the cost per feature can be read from the server log.
 * Only numeric fields are copied by name: user input (transcripts, answers) must never reach the log.
 * @param entry - The feature that called the API, the model, and the `usage` from the response (may be missing).
 */
export function logAiUsage(entry: {
  feature: AiFeature;
  model: string | undefined;
  usage: AiUsage | null | undefined;
}): void {
  console.info(
    JSON.stringify({
      event: "ai_usage",
      feature: entry.feature,
      model: entry.model ?? null,
      usage: pickUsageNumbers(entry.usage),
    }),
  );
}

function pickUsageNumbers(usage: AiUsage | null | undefined) {
  if (!usage) return null;

  // Transcription models bill either by tokens or by audio length.
  if ("type" in usage) {
    if (usage.type === "duration") return { seconds: usage.seconds };
    return {
      input_tokens: usage.input_tokens,
      output_tokens: usage.output_tokens,
      total_tokens: usage.total_tokens,
      audio_tokens: usage.input_token_details?.audio_tokens ?? null,
      text_tokens: usage.input_token_details?.text_tokens ?? null,
    };
  }

  return {
    input_tokens: usage.input_tokens,
    output_tokens: usage.output_tokens,
    total_tokens: usage.total_tokens,
    cached_tokens: usage.input_tokens_details?.cached_tokens ?? null,
    reasoning_tokens: usage.output_tokens_details?.reasoning_tokens ?? null,
  };
}
