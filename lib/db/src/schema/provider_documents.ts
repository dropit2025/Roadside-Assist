import { pgTable, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { providersTable } from "./providers";

export const documentTypeEnum = pgEnum("document_type", [
  "kbis",
  "professional_insurance",
  "professional_card",
  "driving_license",
  "vehicle_registration",
  "agreement",
  "other",
]);

export const documentStatusEnum = pgEnum("document_status", [
  "pending",
  "approved",
  "rejected",
]);

export const providerDocumentsTable = pgTable("provider_documents", {
  id: text("id").primaryKey(),
  providerId: text("provider_id").notNull().references(() => providersTable.id),
  userId: text("user_id").notNull().references(() => usersTable.id),
  type: documentTypeEnum("type").notNull(),
  label: text("label").notNull(),
  fileUrl: text("file_url"),
  fileBase64: text("file_base64"),
  fileName: text("file_name"),
  mimeType: text("mime_type"),
  status: documentStatusEnum("status").notNull().default("pending"),
  rejectionReason: text("rejection_reason"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertProviderDocumentSchema = createInsertSchema(providerDocumentsTable).omit({
  createdAt: true,
  updatedAt: true,
});
export type InsertProviderDocument = z.infer<typeof insertProviderDocumentSchema>;
export type ProviderDocument = typeof providerDocumentsTable.$inferSelect;
