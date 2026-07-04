import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, sourcesTable } from "@workspace/db";
import {
  CreateSourceBody,
  UpdateSourceBody,
  GetSourceParams,
  UpdateSourceParams,
  DeleteSourceParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/sources", async (_req, res): Promise<void> => {
  const sources = await db.select().from(sourcesTable).orderBy(sourcesTable.priority);
  res.json(sources.map(serializeSource));
});

router.post("/sources", async (req, res): Promise<void> => {
  const parsed = CreateSourceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [source] = await db.insert(sourcesTable).values({
    name: parsed.data.name,
    type: parsed.data.type,
    url: parsed.data.url,
    enabled: parsed.data.enabled ?? true,
    fetchIntervalMinutes: parsed.data.fetchIntervalMinutes ?? 30,
    rewriteStyle: parsed.data.rewriteStyle ?? "moderate",
    language: parsed.data.language ?? "English",
    topicKeywords: parsed.data.topicKeywords ?? "",
    priority: parsed.data.priority ?? 5,
  }).returning();

  res.status(201).json(serializeSource(source));
});

router.get("/sources/:id", async (req, res): Promise<void> => {
  const params = GetSourceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [source] = await db.select().from(sourcesTable).where(eq(sourcesTable.id, params.data.id));
  if (!source) {
    res.status(404).json({ error: "Source not found" });
    return;
  }

  res.json(serializeSource(source));
});

router.patch("/sources/:id", async (req, res): Promise<void> => {
  const params = UpdateSourceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateSourceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [source] = await db
    .update(sourcesTable)
    .set(parsed.data)
    .where(eq(sourcesTable.id, params.data.id))
    .returning();

  if (!source) {
    res.status(404).json({ error: "Source not found" });
    return;
  }

  res.json(serializeSource(source));
});

router.delete("/sources/:id", async (req, res): Promise<void> => {
  const params = DeleteSourceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db.delete(sourcesTable).where(eq(sourcesTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Source not found" });
    return;
  }

  res.sendStatus(204);
});

function serializeSource(s: typeof sourcesTable.$inferSelect) {
  return {
    id: s.id,
    name: s.name,
    type: s.type,
    url: s.url,
    enabled: s.enabled,
    fetchIntervalMinutes: s.fetchIntervalMinutes,
    rewriteStyle: s.rewriteStyle,
    language: s.language,
    topicKeywords: s.topicKeywords ?? "",
    priority: s.priority,
    lastFetchedAt: s.lastFetchedAt ? s.lastFetchedAt.toISOString() : null,
    createdAt: s.createdAt.toISOString(),
  };
}

export default router;
