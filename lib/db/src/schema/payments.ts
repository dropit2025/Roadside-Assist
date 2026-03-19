import { pgTable, text, timestamp, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { missionsTable } from "./missions";
import { usersTable } from "./users";
import { providersTable } from "./providers";
import { paymentStatusEnum } from "./missions";

export const paymentsTable = pgTable("payments", {
  id: text("id").primaryKey(),
  missionId: text("mission_id").notNull().references(() => missionsTable.id),
  clientId: text("client_id").notNull().references(() => usersTable.id),
  providerId: text("provider_id").notNull().references(() => providersTable.id),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  status: paymentStatusEnum("status").notNull().default("unpaid"),
  stripeSessionId: text("stripe_session_id"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  refundedAmount: numeric("refunded_amount", { precision: 10, scale: 2 }),
  refundPercent: integer("refund_percent"),
  adminNote: text("admin_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPaymentSchema = createInsertSchema(paymentsTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof paymentsTable.$inferSelect;
