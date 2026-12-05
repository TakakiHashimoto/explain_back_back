import { afterAll, beforeAll, describe, expect, mock, test } from "bun:test";
import express, { type NextFunction, type Request, type Response } from "express";
import type { Server } from "node:http";

// No database or Clerk: requireUser and Prisma are replaced.
// Run: bun test scripts/topics.test.ts
let findManyArgs: { where: unknown } | undefined;

mock.module("../src/middleware/requireUser.js", () => ({
  requireUser: (req: Request, _res: Response, next: NextFunction) => {
    req.user = { id: "user-1" } as Request["user"];
    next();
  },
}));

/** A gap whose review question's latest attempt is `latest`; `null` means never answered. */
const gap = (latest: boolean | null) => ({
  reviewQuestion: { attempts: latest === null ? [] : [{ correct: latest }] },
});

// Rows as Prisma returns them for the select in topics.routes.ts (explanations newest first).
const rows = [
  {
    id: "older",
    name: "Big-O notation",
    explanations: [
      { createdAt: new Date("2026-11-01T00:00:00.000Z"), knowledgeGaps: [gap(true), gap(false)] },
    ],
  },
  {
    id: "newer",
    name: "React useEffect",
    explanations: [
      { createdAt: new Date("2026-12-03T00:00:00.000Z"), knowledgeGaps: [gap(null)] },
      // A gap without a generated question counts as unresolved.
      { createdAt: new Date("2026-11-20T00:00:00.000Z"), knowledgeGaps: [{ reviewQuestion: null }] },
    ],
  },
  {
    id: "clean",
    name: "TCP handshake",
    explanations: [{ createdAt: new Date("2026-11-10T00:00:00.000Z"), knowledgeGaps: [] }],
  },
  { id: "empty", name: "No sessions", explanations: [] },
];

mock.module("../src/lib/prisma.js", () => ({
  prisma: {
    topic: {
      findMany: async (args: { where: unknown }) => {
        findManyArgs = args;
        return rows;
      },
    },
  },
}));

const { topicStatus } = await import("../src/features/topics/topicStatus.js");
const { default: topicRoutes } = await import("../src/features/topics/routes/topics.routes.js");

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  const app = express();
  app.use("/api/v1/topics", topicRoutes);
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  const address = server.address();
  baseUrl = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
});

afterAll(() => {
  server.close();
});

describe("topicStatus", () => {
  test("every gap resolved, or no gaps at all, is mastered", () => {
    expect(topicStatus([true, true])).toBe("mastered");
    expect(topicStatus([])).toBe("mastered");
  });

  test("no gap resolved is a misconception", () => {
    expect(topicStatus([false, false])).toBe("misconception");
  });

  test("some gaps resolved needs review", () => {
    expect(topicStatus([true, false])).toBe("needs_review");
  });
});

describe("GET /api/v1/topics", () => {
  test("lists only the user's topics, newest first, with their status", async () => {
    const res = await fetch(`${baseUrl}/api/v1/topics`);

    expect(res.status).toBe(200);
    expect(findManyArgs?.where).toEqual({ userId: "user-1" });
    expect(await res.json()).toEqual({
      data: [
        {
          id: "newer",
          name: "React useEffect",
          lastExplainedAt: "2026-12-03T00:00:00.000Z",
          status: "misconception",
        },
        {
          id: "clean",
          name: "TCP handshake",
          lastExplainedAt: "2026-11-10T00:00:00.000Z",
          status: "mastered",
        },
        {
          id: "older",
          name: "Big-O notation",
          lastExplainedAt: "2026-11-01T00:00:00.000Z",
          status: "needs_review",
        },
      ],
    });
  });
});
