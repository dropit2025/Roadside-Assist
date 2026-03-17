import { pgTable, text, timestamp, integer, boolean, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { requestsTable } from "./requests";
import { providersTable } from "./providers";

export const offersTable = pgTable("offers", {
  id: text("id").primaryKey(),
  requestId: text("request_id").notNull().references(() => requestsTable.id),
  providerId: text("provider_id").notNull().references(() => providersTable.id),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  estimatedArrivalMinutes: integer("estimated_arrival_minutes").notNull(),
  message: text("message"),
  isAccepted: boolean("is_accepted").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOfferSchema = createInsertSchema(offersTable).omit({
  createdAt: true,
});
export type InsertOffer = z.infer<typeof insertOfferSchema>;
export type Offer = typeof offersTable.$inferSelect;
