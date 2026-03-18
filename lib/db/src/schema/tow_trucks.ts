import { pgTable, text, timestamp, pgEnum, real, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { providersTable } from "./providers";

export const truckTypeEnum = pgEnum("truck_type", [
  "plateau",
  "grue",
  "plateau_grue",
  "plateau_leger",
  "plateau_lourd",
  "benne",
  "camion_atelier",
]);

export const towTrucksTable = pgTable("tow_trucks", {
  id: text("id").primaryKey(),
  providerId: text("provider_id").notNull().references(() => providersTable.id),
  name: text("name").notNull(),
  type: truckTypeEnum("type").notNull(),
  brand: text("brand").notNull(),
  model: text("model").notNull(),
  licensePlate: text("license_plate").notNull(),
  year: integer("year"),
  color: text("color"),
  maxTonnage: real("max_tonnage").notNull(),
  maxVehicleLength: real("max_vehicle_length"),
  maxVehicleWidth: real("max_vehicle_width"),
  maxVehicleWeight: real("max_vehicle_weight"),
  plateformLength: real("plateform_length"),
  plateformWidth: real("plateform_width"),
  hasWinch: boolean("has_winch").notNull().default(false),
  hasFourWheelDrive: boolean("has_four_wheel_drive").notNull().default(false),
  hasLowLoader: boolean("has_low_loader").notNull().default(false),
  isPatrolling: boolean("is_patrolling").notNull().default(false),
  isAvailable: boolean("is_available").notNull().default(true),
  lat: real("lat"),
  lng: real("lng"),
  lastLocationAt: timestamp("last_location_at", { withTimezone: true }),
  services: text("services").array().notNull().default([]),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTowTruckSchema = createInsertSchema(towTrucksTable).omit({
  createdAt: true,
  updatedAt: true,
  lastLocationAt: true,
});
export type InsertTowTruck = z.infer<typeof insertTowTruckSchema>;
export type TowTruck = typeof towTrucksTable.$inferSelect;
