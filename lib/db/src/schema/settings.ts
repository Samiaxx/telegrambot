import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("bot_settings", {
  id: serial("id").primaryKey(),
  rewriteEnabled: boolean("rewrite_enabled").notNull().default(true),
  defaultRewriteStyle: text("default_rewrite_style").notNull().default("moderate"),
  maxPostsPerHour: integer("max_posts_per_hour").notNull().default(10),
  includeImages: boolean("include_images").notNull().default(true),
  botEnabled: boolean("bot_enabled").notNull().default(true),
  geminiModel: text("gemini_model").notNull().default("gemini-2.5-flash"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
