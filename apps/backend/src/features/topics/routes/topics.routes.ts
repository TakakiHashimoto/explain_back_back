import { Router } from "express";
import { prisma } from "../../../lib/prisma.js";
import { requireUser } from "../../../middleware/requireUser.js";
import { topicStatus } from "../topicStatus.js";

const router = Router();

router.use(requireUser);

/** Lists the user's topics, most recently explained first, with each topic's status. */
router.get("/", async (req, res) => {
  const topics = await prisma.topic.findMany({
    where: { userId: req.user!.id },
    select: {
      id: true,
      name: true,
      explanations: {
        orderBy: { createdAt: "desc" },
        select: {
          createdAt: true,
          knowledgeGaps: {
            select: {
              reviewQuestion: {
                select: {
                  attempts: {
                    orderBy: { createdAt: "desc" },
                    take: 1,
                    select: { correct: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  const data = topics
    .flatMap((topic) => {
      const [latest] = topic.explanations;
      // A topic is only created together with its first explanation, so this
      // only skips rows left without one. Listing those needs a "not explained" state.
      if (!latest) return [];
      return [
        {
          id: topic.id,
          name: topic.name,
          lastExplainedAt: latest.createdAt.toISOString(),
          status: topicStatus(
            topic.explanations.flatMap((explanation) =>
              explanation.knowledgeGaps.map(
                (gap) => gap.reviewQuestion?.attempts[0]?.correct === true,
              ),
            ),
          ),
        },
      ];
    })
    // ISO 8601 strings in UTC sort the same as the dates they hold.
    .sort((a, b) => b.lastExplainedAt.localeCompare(a.lastExplainedAt));

  res.json({ data });
});

export default router;
