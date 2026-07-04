import { Router, type IRouter } from "express";
import { db, settingsTable } from "@workspace/db";
import { UpdateSettingsBody } from "@workspace/api-zod";
import { reloadSchedules } from "../lib/scheduler";

const router: IRouter = Router();

async function getOrCreateSettings() {
  const rows = await db.select().from(settingsTable).limit(1);
  if (rows[0]) return rows[0];

  const [created] = await db.insert(settingsTable).values({}).returning();
  return created;
}

router.get("/settings", async (_req, res): Promise<void> => {
  const settings = await getOrCreateSettings();
  res.json(serializeSettings(settings));
});

router.patch("/settings", async (req, res): Promise<void> => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await getOrCreateSettings();
  const [updated] = await db
    .update(settingsTable)
    .set(parsed.data)
    .returning();

  await reloadSchedules();

  res.json(serializeSettings(updated));
});

function serializeSettings(s: typeof settingsTable.$inferSelect) {
  return {
    id: s.id,
    rewriteEnabled: s.rewriteEnabled,
    defaultRewriteStyle: s.defaultRewriteStyle,
    maxPostsPerHour: s.maxPostsPerHour,
    includeImages: s.includeImages,
    botEnabled: s.botEnabled,
    geminiModel: s.geminiModel,
  };
}

export default router;
