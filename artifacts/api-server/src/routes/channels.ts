import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, channelsTable } from "@workspace/db";
import {
  CreateChannelBody,
  UpdateChannelBody,
  UpdateChannelParams,
  DeleteChannelParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/channels", async (_req, res): Promise<void> => {
  const channels = await db.select().from(channelsTable).orderBy(channelsTable.createdAt);
  res.json(channels.map(serializeChannel));
});

router.post("/channels", async (req, res): Promise<void> => {
  const parsed = CreateChannelBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [channel] = await db.insert(channelsTable).values({
    name: parsed.data.name,
    telegramId: parsed.data.telegramId,
    enabled: parsed.data.enabled ?? true,
  }).returning();

  res.status(201).json(serializeChannel(channel));
});

router.patch("/channels/:id", async (req, res): Promise<void> => {
  const params = UpdateChannelParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateChannelBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [channel] = await db
    .update(channelsTable)
    .set(parsed.data)
    .where(eq(channelsTable.id, params.data.id))
    .returning();

  if (!channel) {
    res.status(404).json({ error: "Channel not found" });
    return;
  }

  res.json(serializeChannel(channel));
});

router.delete("/channels/:id", async (req, res): Promise<void> => {
  const params = DeleteChannelParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db.delete(channelsTable).where(eq(channelsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Channel not found" });
    return;
  }

  res.sendStatus(204);
});

function serializeChannel(c: typeof channelsTable.$inferSelect) {
  return {
    id: c.id,
    name: c.name,
    telegramId: c.telegramId,
    enabled: c.enabled,
    createdAt: c.createdAt.toISOString(),
  };
}

export default router;
