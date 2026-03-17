import { pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { missionsTable } from "./missions";
import { usersTable } from "./users";
import { providersTable } from "./providers";

export const ratingsTable = pgTable("ratings", {
  id: text("id").primaryKey(),
  missionId: text("mission_id").notNull().references(() => missionsTable.id).unique(),
  clientId: text("client_id").notNull().references(() => usersTable.id),
  providerId: text("provider_id").notNull().references(() => providersTable.id),
  score: integer("score").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertRatingSchema = createInsertSchema(ratingsTable).omit({
  createdAt: true,
});
export type InsertRating = z.infer<typeof insertRatingSchema>;
export type Rating = typeof ratingsTable.$inferSelect;
