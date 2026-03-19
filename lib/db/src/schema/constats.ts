import { pgTable, text, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { requestsTable } from "./requests";

export const constatsTable = pgTable("constats", {
  id: text("id").primaryKey(),
  requestId: text("request_id").notNull().references(() => requestsTable.id),
  clientId: text("client_id").notNull().references(() => usersTable.id),

  accidentDate: text("accident_date"),
  accidentTime: text("accident_time"),
  accidentLocation: text("accident_location"),
  nbInjured: integer("nb_injured").default(0),
  policeReport: boolean("police_report").default(false),

  aFullName: text("a_full_name"),
  aAddress: text("a_address"),
  aPhone: text("a_phone"),
  aEmail: text("a_email"),
  aInsuranceCompany: text("a_insurance_company"),
  aPolicyNumber: text("a_policy_number"),
  aVehiclePlate: text("a_vehicle_plate"),
  aVehicleMake: text("a_vehicle_make"),
  aVehicleModel: text("a_vehicle_model"),
  aDriverName: text("a_driver_name"),

  bFullName: text("b_full_name"),
  bAddress: text("b_address"),
  bPhone: text("b_phone"),
  bEmail: text("b_email"),
  bInsuranceCompany: text("b_insurance_company"),
  bPolicyNumber: text("b_policy_number"),
  bVehiclePlate: text("b_vehicle_plate"),
  bVehicleMake: text("b_vehicle_make"),
  bVehicleModel: text("b_vehicle_model"),
  bDriverName: text("b_driver_name"),

  circumstances: text("circumstances"),
  aResponsible: boolean("a_responsible"),
  witnesses: text("witnesses"),
  damagesDescription: text("damages_description"),

  status: text("status").notNull().default("draft"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Constat = typeof constatsTable.$inferSelect;
