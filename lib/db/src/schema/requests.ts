import { pgTable, text, timestamp, pgEnum, real, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const breakdownTypeEnum = pgEnum("breakdown_type", [
  "towing", "flat_tire", "battery", "fuel", "lockout", "accident", "other"
]);

export const requestStatusEnum = pgEnum("request_status", [
  "draft", "submitted", "dispatching", "offer_selected", "expired", "cancelled", "no_providers_found"
]);

export const requestsTable = pgTable("requests", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull().references(() => usersTable.id),
  breakdownType: breakdownTypeEnum("breakdown_type").notNull(),
  description: text("description"),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  address: text("address"),
  insuranceInfo: text("insurance_info"),
  isAutoroute: boolean("is_autoroute").notNull().default(false),
  autorouteMarker: text("autoroute_marker"),
  status: requestStatusEnum("status").notNull().default("submitted"),
  dispatchedProviderId: text("dispatched_provider_id"),
  dispatchAttempts: integer("dispatch_attempts").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertRequestSchema = createInsertSchema(requestsTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertRequest = z.infer<typeof insertRequestSchema>;
export type Request = typeof requestsTable.$inferSelect;
