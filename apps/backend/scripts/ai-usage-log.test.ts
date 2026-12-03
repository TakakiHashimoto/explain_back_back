import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { logAiUsage } from "../src/lib/ai/logAiUsage.js";

// Unit test for the AI usage log line. No OpenAI call: the usage objects are built by hand.

let infoSpy: ReturnType<typeof spyOn>;

beforeEach(() => {
  infoSpy = spyOn(console, "info").mockImplementation(() => {});
});

afterEach(() => {
  infoSpy.mockRestore();
});

function loggedLine() {
  expect(infoSpy).toHaveBeenCalledTimes(1);
  return JSON.parse(infoSpy.mock.calls[0][0] as string);
}

describe("logAiUsage", () => {
  test("logs Responses API tokens with cached and reasoning details", () => {
    logAiUsage({
      feature: "explanation_analysis",
      model: "gpt-6-luna-2026-10-01",
      usage: {
        input_tokens: 1200,
        input_tokens_details: { cached_tokens: 1024, cache_write_tokens: 0 },
        output_tokens: 300,
        output_tokens_details: { reasoning_tokens: 120 },
        total_tokens: 1500,
      },
    });

    expect(loggedLine()).toEqual({
      event: "ai_usage",
      feature: "explanation_analysis",
      model: "gpt-6-luna-2026-10-01",
      usage: {
        input_tokens: 1200,
        output_tokens: 300,
        total_tokens: 1500,
        cached_tokens: 1024,
        reasoning_tokens: 120,
      },
    });
  });

  test("logs token-billed transcription with audio and text tokens", () => {
    logAiUsage({
      feature: "transcription",
      model: "gpt-4o-transcribe",
      usage: {
        type: "tokens",
        input_tokens: 900,
        output_tokens: 150,
        total_tokens: 1050,
        input_token_details: { audio_tokens: 880, text_tokens: 20 },
      },
    });

    expect(loggedLine().usage).toEqual({
      input_tokens: 900,
      output_tokens: 150,
      total_tokens: 1050,
      audio_tokens: 880,
      text_tokens: 20,
    });
  });

  test("logs duration-billed transcription as seconds", () => {
    logAiUsage({
      feature: "transcription",
      model: "whisper-1",
      usage: { type: "duration", seconds: 42 },
    });

    expect(loggedLine().usage).toEqual({ seconds: 42 });
  });

  test("still logs a line when usage or model is missing", () => {
    logAiUsage({ feature: "review_answer_evaluation", model: undefined, usage: undefined });

    expect(loggedLine()).toEqual({
      event: "ai_usage",
      feature: "review_answer_evaluation",
      model: null,
      usage: null,
    });
  });

  test("never copies non-numeric fields from the usage object", () => {
    // A future SDK could add fields; only the named numbers may reach the log.
    const usage = {
      input_tokens: 1,
      input_tokens_details: { cached_tokens: 0, cache_write_tokens: 0 },
      output_tokens: 1,
      output_tokens_details: { reasoning_tokens: 0 },
      total_tokens: 2,
      transcript: "secret user text",
    };

    logAiUsage({ feature: "review_question_generation", model: "m", usage });

    expect(infoSpy.mock.calls[0][0]).not.toContain("secret user text");
  });
});
