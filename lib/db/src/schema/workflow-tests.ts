import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const workflowTestsTable = pgTable("workflow_tests", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category", { enum: ["login", "sales", "returns", "inventory", "reporting", "training", "configuration", "other"] }).notNull().default("other"),
  status: text("status", { enum: ["pending", "pass", "fail", "blocked"] }).notNull().default("pending"),
  tester: text("tester"),
  notes: text("notes"),
  locationId: integer("location_id"),
  phaseId: integer("phase_id"),
  testedAt: timestamp("tested_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertWorkflowTestSchema = createInsertSchema(workflowTestsTable).omit({ id: true, createdAt: true });
export type InsertWorkflowTest = z.infer<typeof insertWorkflowTestSchema>;
export type WorkflowTest = typeof workflowTestsTable.$inferSelect;
