import { pgTable, text, timestamp, pgEnum, numeric, integer, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const providerStatusEnum = pgEnum("provider_status", ["pending", "approved", "rejected"]);

export const providersTable = pgTable("providers", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id),
  companyName: text("company_name").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  siret: text("siret"),
  lat: real("lat"),
  lng: real("lng"),
  serviceRadius: integer("service_radius").notNull().default(30),
  alertRadius: integer("alert_radius").notNull().default(15),
  geofenceEnabled: boolean("geofence_enabled").notNull().default(true),
  services: text("services").array().notNull().default([]),
  badges: text("badges").array().notNull().default([]),
  status: providerStatusEnum("status").notNull().default("pending"),
  isOnline: boolean("is_online").notNull().default(false),
  rating: real("rating"),
  totalMissions: integer("total_missions").notNull().default(0),
  totalEarnings: numeric("total_earnings", { precision: 10, scale: 2 }).notNull().default("0"),
  totalReceived: integer("total_received").notNull().default(0),
  totalAccepted: integer("total_accepted").notNull().default(0),
  acceptanceRate: real("acceptance_rate").notNull().default(1.0),
  avgResponseTimeSeconds: integer("avg_response_time_seconds"),
  documentsComplete: boolean("documents_complete").notNull().default(false),
  stripeAccountId: text("stripe_account_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertProviderSchema = createInsertSchema(providersTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertProvider = z.infer<typeof insertProviderSchema>;
export type Provider = typeof providersTable.$inferSelect;
