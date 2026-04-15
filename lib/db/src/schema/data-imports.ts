import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const dataImportsTable = pgTable("data_imports", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type", { enum: ["products", "customers", "inventory", "pricing", "vendors", "other"] }).notNull().default("other"),
  status: text("status", { enum: ["pending", "running", "completed", "failed"] }).notNull().default("pending"),
  recordsProcessed: integer("records_processed"),
  recordsTotal: integer("records_total"),
  notes: text("notes"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertDataImportSchema = createInsertSchema(dataImportsTable).omit({ id: true, createdAt: true });
export type InsertDataImport = z.infer<typeof insertDataImportSchema>;
export type DataImport = typeof dataImportsTable.$inferSelect;
