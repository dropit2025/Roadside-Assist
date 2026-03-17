import { pgTable, text, timestamp, pgEnum, numeric, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { requestsTable } from "./requests";
import { offersTable } from "./offers";
import { usersTable } from "./users";
import { providersTable } from "./providers";

export const missionStatusEnum = pgEnum("mission_status", [
  "awaiting_provider_acceptance", "accepted", "en_route", "on_site", "completed", "cancelled"
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "unpaid", "processing", "paid", "failed", "refunded"
]);

export const missionsTable = pgTable("missions", {
  id: text("id").primaryKey(),
  requestId: text("request_id").notNull().references(() => requestsTable.id),
  offerId: text("offer_id").notNull().references(() => offersTable.id),
  clientId: text("client_id").notNull().references(() => usersTable.id),
  providerId: text("provider_id").notNull().references(() => providersTable.id),
  status: missionStatusEnum("status").notNull().default("awaiting_provider_acceptance"),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  paymentStatus: paymentStatusEnum("payment_status").notNull().default("unpaid"),
  providerLat: real("provider_lat"),
  providerLng: real("provider_lng"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMissionSchema = createInsertSchema(missionsTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertMission = z.infer<typeof insertMissionSchema>;
export type Mission = typeof missionsTable.$inferSelect;
