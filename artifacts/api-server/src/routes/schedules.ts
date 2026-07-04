import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, schedulesTable, sourcesTable, channelsTable } from "@workspace/db";
import {
  CreateScheduleBody,
  UpdateScheduleBody,
  UpdateScheduleParams,
  DeleteScheduleParams,
} from "@workspace/api-zod";
import { reloadSchedules } from "../lib/scheduler";

const router: IRouter = Router();

router.get("/schedules", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      schedule: schedulesTable,
      sourceName: sourcesTable.name,
      channelName: channelsTable.name,
    })
    .from(schedulesTable)
    .leftJoin(sourcesTable, eq(schedulesTable.sourceId, sourcesTable.id))
    .leftJoin(channelsTable, eq(schedulesTable.channelId, channelsTable.id))
    .orderBy(schedulesTable.createdAt);

  res.json(rows.map(r => serializeSchedule(r.schedule, r.sourceName, r.channelName)));
});

router.post("/schedules", async (req, res): Promise<void> => {
  const parsed = CreateScheduleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [schedule] = await db.insert(schedulesTable).values({
    sourceId: parsed.data.sourceId,
    channelId: parsed.data.channelId,
    cronExpression: parsed.data.cronExpression,
    enabled: parsed.data.enabled ?? true,
  }).returning();

  await reloadSchedules();

  const [source] = await db.select().from(sourcesTable).where(eq(sourcesTable.id, schedule.sourceId));
  const [channel] = await db.select().from(channelsTable).where(eq(channelsTable.id, schedule.channelId));

  res.status(201).json(serializeSchedule(schedule, source?.name ?? null, channel?.name ?? null));
});

router.patch("/schedules/:id", async (req, res): Promise<void> => {
  const params = UpdateScheduleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateScheduleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [schedule] = await db
    .update(schedulesTable)
    .set(parsed.data)
    .where(eq(schedulesTable.id, params.data.id))
    .returning();

  if (!schedule) {
    res.status(404).json({ error: "Schedule not found" });
    return;
  }

  await reloadSchedules();

  const [source] = await db.select().from(sourcesTable).where(eq(sourcesTable.id, schedule.sourceId));
  const [channel] = await db.select().from(channelsTable).where(eq(channelsTable.id, schedule.channelId));

  res.json(serializeSchedule(schedule, source?.name ?? null, channel?.name ?? null));
});

router.delete("/schedules/:id", async (req, res): Promise<void> => {
  const params = DeleteScheduleParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db.delete(schedulesTable).where(eq(schedulesTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Schedule not found" });
    return;
  }

  await reloadSchedules();
  res.sendStatus(204);
});

function serializeSchedule(
  s: typeof schedulesTable.$inferSelect,
  sourceName: string | null | undefined,
  channelName: string | null | undefined
) {
  return {
    id: s.id,
    sourceId: s.sourceId,
    channelId: s.channelId,
    sourceName: sourceName ?? null,
    channelName: channelName ?? null,
    cronExpression: s.cronExpression,
    enabled: s.enabled,
    createdAt: s.createdAt.toISOString(),
  };
}

export default router;
