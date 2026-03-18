import { pgTable, text, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { providersTable } from "./providers";
import { towTrucksTable } from "./tow_trucks";

export const driverStatusEnum = pgEnum("driver_status", [
  "active",
  "inactive",
  "suspended",
]);

export const driversTable = pgTable("drivers", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => usersTable.id),
  providerId: text("provider_id").notNull().references(() => providersTable.id),
  truckId: text("truck_id").references(() => towTrucksTable.id),
  licenseNumber: text("license_number"),
  licenseExpiry: timestamp("license_expiry", { withTimezone: true }),
  status: driverStatusEnum("status").notNull().default("active"),
  isOnDuty: boolean("is_on_duty").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertDriverSchema = createInsertSchema(driversTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertDriver = z.infer<typeof insertDriverSchema>;
export type Driver = typeof driversTable.$inferSelect;
