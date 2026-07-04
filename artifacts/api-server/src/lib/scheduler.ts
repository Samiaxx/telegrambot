import * as cron from "node-cron";
import { db } from "@workspace/db";
import { schedulesTable, sourcesTable, channelsTable, postsTable, settingsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { scrapeWebsite } from "./scraper";
import { rewriteText } from "./gemini";
import { sendMessage } from "./telegram";
import { logger } from "./logger";

const activeCronJobs = new Map<number, cron.ScheduledTask>();

async function getSettings() {
  const rows = await db.select().from(settingsTable).limit(1);
  return rows[0] ?? null;
}

async function processSource(
  sourceId: number,
  channelId: number,
  settings: { rewriteEnabled: boolean; geminiModel: string },
  channelTelegramId: string,
  includeImages: boolean
): Promise<number> {
  const [source] = await db.select().from(sourcesTable).where(eq(sourcesTable.id, sourceId));
  if (!source || !source.enabled) return 0;

  let items: { text: string; imageUrl?: string }[] = [];

  if (source.type === "website") {
    items = await scrapeWebsite(source.url);
  } else if (source.type === "telegram_group") {
    logger.info({ sourceId, url: source.url }, "Telegram group repost not yet implemented in scraper mode");
    items = [];
  }

  let posted = 0;
  for (const item of items) {
    try {
      let finalText = item.text;
      if (settings.rewriteEnabled) {
        finalText = await rewriteText(
          item.text,
          source.rewriteStyle,
          settings.geminiModel,
          source.language ?? "English",
          source.topicKeywords ?? "",
        );
      }

      // If Gemini decided the content doesn't match topic keywords, skip it
      if (finalText === "SKIP") {
        logger.info({ sourceId }, "Skipping item — does not match topic keywords");
        continue;
      }

      const imageUrl = includeImages ? (item.imageUrl ?? null) : null;
      const success = await sendMessage(channelTelegramId, finalText, imageUrl);

      await db.insert(postsTable).values({
        sourceId,
        channelId,
        originalText: item.text,
        rewrittenText: finalText,
        imageUrl,
        status: success ? "success" : "failed",
        errorMessage: success ? null : "Failed to send to Telegram",
        publishedAt: new Date(),
      });

      if (success) posted++;
    } catch (err) {
      logger.error({ err, sourceId }, "Error processing item");
      await db.insert(postsTable).values({
        sourceId,
        channelId,
        originalText: item.text,
        rewrittenText: item.text,
        imageUrl: null,
        status: "failed",
        errorMessage: String(err),
        publishedAt: new Date(),
      });
    }
  }

  // Update lastFetchedAt
  await db
    .update(sourcesTable)
    .set({ lastFetchedAt: new Date() })
    .where(eq(sourcesTable.id, sourceId));

  return posted;
}

export async function triggerManual(): Promise<number> {
  const settings = await getSettings();
  if (!settings || !settings.botEnabled) return 0;

  const schedules = await db
    .select({
      schedule: schedulesTable,
      source: sourcesTable,
      channel: channelsTable,
    })
    .from(schedulesTable)
    .leftJoin(sourcesTable, eq(schedulesTable.sourceId, sourcesTable.id))
    .leftJoin(channelsTable, eq(schedulesTable.channelId, channelsTable.id))
    .where(and(eq(schedulesTable.enabled, true)));

  let totalPosted = 0;
  for (const { schedule, source, channel } of schedules) {
    if (!source || !channel || !channel.enabled) continue;
    const posted = await processSource(
      schedule.sourceId,
      schedule.channelId,
      { rewriteEnabled: settings.rewriteEnabled, geminiModel: settings.geminiModel },
      channel.telegramId,
      settings.includeImages
    );
    totalPosted += posted;
  }
  return totalPosted;
}

export async function startScheduler() {
  logger.info("Starting scheduler");
  await reloadSchedules();
}

export async function reloadSchedules() {
  // Stop all existing jobs
  for (const [id, job] of activeCronJobs.entries()) {
    job.stop();
    activeCronJobs.delete(id);
    logger.info({ scheduleId: id }, "Stopped cron job");
  }

  const settings = await getSettings();
  if (!settings || !settings.botEnabled) {
    logger.info("Bot disabled, skipping schedule load");
    return;
  }

  const schedules = await db
    .select({
      schedule: schedulesTable,
      source: sourcesTable,
      channel: channelsTable,
    })
    .from(schedulesTable)
    .leftJoin(sourcesTable, eq(schedulesTable.sourceId, sourcesTable.id))
    .leftJoin(channelsTable, eq(schedulesTable.channelId, channelsTable.id))
    .where(eq(schedulesTable.enabled, true));

  for (const { schedule, source, channel } of schedules) {
    if (!source || !channel || !channel.enabled || !source.enabled) continue;

    const cronExpr = schedule.cronExpression;
    if (!cron.validate(cronExpr)) {
      logger.warn({ scheduleId: schedule.id, cronExpr }, "Invalid cron expression, skipping");
      continue;
    }

    const task = cron.schedule(cronExpr, async () => {
      logger.info({ scheduleId: schedule.id }, "Running scheduled fetch");
      await processSource(
        schedule.sourceId,
        schedule.channelId,
        { rewriteEnabled: settings.rewriteEnabled, geminiModel: settings.geminiModel },
        channel.telegramId,
        settings.includeImages
      );
    });

    activeCronJobs.set(schedule.id, task);
    logger.info({ scheduleId: schedule.id, cronExpr }, "Scheduled cron job started");
  }

  logger.info({ count: activeCronJobs.size }, "Scheduler loaded");
}
