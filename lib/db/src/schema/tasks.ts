import { pgTable, serial, text, integer, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { phasesTable } from "./phases";
import { locationsTable } from "./locations";
import { teamMembersTable } from "./team-members";

export const tasksTable = pgTable("tasks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status", { enum: ["todo", "in_progress", "done", "blocked"] }).notNull().default("todo"),
  priority: text("priority", { enum: ["low", "medium", "high", "critical"] }).notNull().default("medium"),
  locationId: integer("location_id").references(() => locationsTable.id, { onDelete: "set null" }),
  phaseId: integer("phase_id").notNull().references(() => phasesTable.id, { onDelete: "cascade" }),
  assigneeId: integer("assignee_id").references(() => teamMembersTable.id, { onDelete: "set null" }),
  dueDate: date("due_date"),
  category: text("category", { enum: ["hardware", "software", "training", "data_migration", "testing", "go_live"] }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTaskSchema = createInsertSchema(tasksTable).omit({ id: true, createdAt: true });
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Task = typeof tasksTable.$inferSelect;
