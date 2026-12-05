import express, {
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { clerkMiddleware } from "@clerk/express";
import authRoutes from "./features/me/routes/me.routes.js";
import devRoutes from "./features/usage/routes/dev.routes.js";
import usageRoutes from "./features/usage/routes/usage.routes.js";
import revenuecatWebhookRoutes from "./features/usage/routes/revenuecatWebhook.routes.js";
import clerkWebhookRoutes from "./features/me/routes/clerkWebhook.routes.js";
import { AppError, sendError } from "./lib/errors.js";
import reviewRouter from "./features/review/routes/review.router.js";
import reviewQuestionRouter from "./features/review/routes/reviewQuestion.router.js";
import dueReviewRouter from "./features/review/routes/dueReview.router.js";
import explanationRouter from "./features/explanation/routes/explanation.routes.js";
import topicRoutes from "./features/topics/routes/topics.routes.js";

export const app = express();

// Mounted before express.json(): Svix signs the raw request body,
// and express.json() replaces it with a parsed object.
app.use("/api/v1/webhooks", clerkWebhookRoutes);

app.use(express.json());
// health check end point
app.get("/health", (_req, res) => {
  // The E2E runner refuses to start unless the fake evaluator is on (no OpenAI cost).
  const fake = process.env.FAKE_AI_EVALUATION === "true";
  res
    .status(200)
    .json({ status: "ok", ...(fake && { fakeAiEvaluation: true }) });
});
// Server-to-server webhooks: authenticated by their own header, so they sit before Clerk.
// express.json() above parses their body.
app.use("/api/v1/webhooks", revenuecatWebhookRoutes);
// checks request cookies and headers for session tokens, then attaches an authentication object to the Express request
app.use(clerkMiddleware());

app.use("/api/v1/me", authRoutes);
app.use("/api/v1/me", usageRoutes);
app.use("/api/v1/review-questions", reviewRouter);
app.use("/api/v1/knowledge-gaps", reviewQuestionRouter);
app.use("/api/v1/reviews", dueReviewRouter);
app.use("/api/v1/explanations", explanationRouter);
app.use("/api/v1/topics", topicRoutes);

// test endpoint
if (process.env.NODE_ENV === "development") {
  app.use("/api/v1/dev", devRoutes);
}

app.use((_req, res) => {
  sendError(res, "NOT_FOUND");
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);

  if (err instanceof AppError) {
    sendError(res, err.code);
    return;
  }

  const status = (err as { status?: number }).status;
  if (status && status >= 400 && status < 500) {
    sendError(res, "BAD_REQUEST");
    return;
  }

  sendError(res, "INTERNAL_ERROR");
});
