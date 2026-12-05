-- AlterTable
ALTER TABLE "Explanation" ADD COLUMN     "topicId" TEXT;

-- CreateTable
CREATE TABLE "Topic" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Topic_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Topic_userId_name_key" ON "Topic"("userId", "name");

-- CreateIndex
CREATE INDEX "Explanation_topicId_idx" ON "Explanation"("topicId");

-- AddForeignKey
ALTER TABLE "Topic" ADD CONSTRAINT "Topic_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Explanation" ADD CONSTRAINT "Explanation_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill (hand-written): one Topic per distinct (userId, topic) of the existing
-- explanations, then link each explanation to it. Prisma's uuid() default runs in the
-- client, so the ids come from gen_random_uuid() here.
INSERT INTO "Topic" ("id", "userId", "name", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, "userId", "topic", MIN("createdAt"), MAX("createdAt")
FROM "Explanation"
GROUP BY "userId", "topic";

UPDATE "Explanation" AS e
SET "topicId" = t."id"
FROM "Topic" AS t
WHERE t."userId" = e."userId" AND t."name" = e."topic";
