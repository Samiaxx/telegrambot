import { Router, type IRouter } from "express";
import { eq, desc, count, gte, and, sql } from "drizzle-orm";
import { db, postsTable, sourcesTable, channelsTable } from "@workspace/db";
import { ListPostsQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/posts/stats", async (_req, res): Promise<void> => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [totalAllTime] = await db.select({ count: count() }).from(postsTable);
  const [totalToday] = await db
    .select({ count: count() })
    .from(postsTable)
    .where(gte(postsTable.publishedAt, todayStart));
  const [totalWeek] = await db
    .select({ count: count() })
    .from(postsTable)
    .where(gte(postsTable.publishedAt, weekStart));
  const [successCount] = await db
    .select({ count: count() })
    .from(postsTable)
    .where(eq(postsTable.status, "success"));

  const [activeSources] = await db
    .select({ count: count() })
    .from(sourcesTable)
    .where(eq(sourcesTable.enabled, true));
  const [activeChannels] = await db
    .select({ count: count() })
    .from(channelsTable)
    .where(eq(channelsTable.enabled, true));

  const total = totalAllTime.count;
  const successRate = total > 0 ? (successCount.count / total) * 100 : 0;

  res.json({
    totalToday: totalToday.count,
    totalWeek: totalWeek.count,
    totalAllTime: total,
    successRate: Math.round(successRate * 10) / 10,
    activeSourcesCount: activeSources.count,
    activeChannelsCount: activeChannels.count,
  });
});

router.get("/posts", async (req, res): Promise<void> => {
  const parsed = ListPostsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const limit = parsed.data.limit ?? 50;
  const offset = parsed.data.offset ?? 0;
  const sourceId = parsed.data.sourceId ?? null;

  const whereConditions = sourceId != null ? [eq(postsTable.sourceId, sourceId)] : [];

  const rows = await db
    .select({
      post: postsTable,
      sourceName: sourcesTable.name,
      channelName: channelsTable.name,
    })
    .from(postsTable)
    .leftJoin(sourcesTable, eq(postsTable.sourceId, sourcesTable.id))
    .leftJoin(channelsTable, eq(postsTable.channelId, channelsTable.id))
    .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)
    .orderBy(desc(postsTable.publishedAt))
    .limit(limit)
    .offset(offset);

  const [totalResult] = await db
    .select({ count: count() })
    .from(postsTable)
    .where(whereConditions.length > 0 ? and(...whereConditions) : undefined);

  res.json({
    posts: rows.map(r => serializePost(r.post, r.sourceName, r.channelName)),
    total: totalResult.count,
  });
});

function serializePost(
  p: typeof postsTable.$inferSelect,
  sourceName: string | null | undefined,
  channelName: string | null | undefined
) {
  return {
    id: p.id,
    sourceId: p.sourceId,
    channelId: p.channelId,
    sourceName: sourceName ?? null,
    channelName: channelName ?? null,
    originalText: p.originalText,
    rewrittenText: p.rewrittenText,
    imageUrl: p.imageUrl ?? null,
    status: p.status,
    errorMessage: p.errorMessage ?? null,
    publishedAt: p.publishedAt.toISOString(),
  };
}

export default router;
