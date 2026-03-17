import { pgTable, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { missionsTable } from "./missions";
import { usersTable } from "./users";

export const disputeTypeEnum = pgEnum("dispute_type", [
  "quality_issue", "pricing_issue", "damage", "no_show", "other"
]);

export const disputeStatusEnum = pgEnum("dispute_status", [
  "open", "under_review", "resolved", "rejected"
]);

export const disputesTable = pgTable("disputes", {
  id: text("id").primaryKey(),
  missionId: text("mission_id").notNull().references(() => missionsTable.id),
  clientId: text("client_id").notNull().references(() => usersTable.id),
  type: disputeTypeEnum("type").notNull(),
  description: text("description").notNull(),
  status: disputeStatusEnum("status").notNull().default("open"),
  adminNote: text("admin_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDisputeSchema = createInsertSchema(disputesTable).omit({ createdAt: true, updatedAt: true });
export type InsertDispute = z.infer<typeof insertDisputeSchema>;
export type Dispute = typeof disputesTable.$inferSelect;
