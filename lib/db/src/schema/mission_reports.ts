import { pgTable, text, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { missionsTable } from "./missions";
import { usersTable } from "./users";

export const missionReportsTable = pgTable("mission_reports", {
  id: text("id").primaryKey(),
  missionId: text("mission_id").notNull().references(() => missionsTable.id).unique(),
  providerId: text("provider_id").notNull().references(() => usersTable.id),
  serviceDescription: text("service_description").notNull(),
  laborCost: numeric("labor_cost", { precision: 10, scale: 2 }).notNull().default("0"),
  partsCost: numeric("parts_cost", { precision: 10, scale: 2 }).notNull().default("0"),
  photos: text("photos").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMissionReportSchema = createInsertSchema(missionReportsTable).omit({ createdAt: true });
export type InsertMissionReport = z.infer<typeof insertMissionReportSchema>;
export type MissionReport = typeof missionReportsTable.$inferSelect;
