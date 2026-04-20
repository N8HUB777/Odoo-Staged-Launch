import { Router, type IRouter } from "express";
import { eq, sql, and, isNull, type SQL } from "drizzle-orm";
import { db, notesTable } from "@workspace/db";
import { requireAdmin } from "../middlewares/requireAdmin";

const router: IRouter = Router();

function parseIntOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = parseInt(String(v));
  return Number.isFinite(n) ? n : null;
}

router.get("/notes", async (req, res): Promise<void> => {
  const conditions: SQL[] = [];
  const phaseId = parseIntOrNull(req.query.phaseId);
  const locationId = parseIntOrNull(req.query.locationId);
  const taskId = parseIntOrNull(req.query.taskId);
  const workflowTestId = parseIntOrNull(req.query.workflowTestId);
  if (phaseId !== null) conditions.push(eq(notesTable.phaseId, phaseId));
  if (locationId !== null) conditions.push(eq(notesTable.locationId, locationId));
  if (taskId !== null) conditions.push(eq(notesTable.taskId, taskId));
  if (workflowTestId !== null) conditions.push(eq(notesTable.workflowTestId, workflowTestId));

  // "general" filter: no entity attached
  if (req.query.general === "true") {
    conditions.push(isNull(notesTable.phaseId));
    conditions.push(isNull(notesTable.locationId));
    conditions.push(isNull(notesTable.taskId));
    conditions.push(isNull(notesTable.workflowTestId));
  }

  const rows = conditions.length > 0
    ? await db.select().from(notesTable).where(and(...conditions)).orderBy(notesTable.updatedAt)
    : await db.select().from(notesTable).orderBy(notesTable.updatedAt);
  res.json(rows.reverse());
});

router.post("/notes", async (req, res): Promise<void> => {
  const { title, content, author, phaseId, locationId, taskId, workflowTestId } = req.body ?? {};
  if (!title) { res.status(400).json({ error: "title is required" }); return; }
  const [row] = await db.insert(notesTable).values({
    title,
    content: content ?? "",
    author: author ?? null,
    phaseId: phaseId ?? null,
    locationId: locationId ?? null,
    taskId: taskId ?? null,
    workflowTestId: workflowTestId ?? null,
  }).returning();
  res.status(201).json(row);
});

router.patch("/notes/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const { title, content, author, phaseId, locationId, taskId, workflowTestId } = req.body ?? {};
  const updates: Record<string, unknown> = { updatedAt: sql`now()` };
  if (title !== undefined) updates.title = title;
  if (content !== undefined) updates.content = content;
  if (author !== undefined) updates.author = author;
  if (phaseId !== undefined) updates.phaseId = phaseId;
  if (locationId !== undefined) updates.locationId = locationId;
  if (taskId !== undefined) updates.taskId = taskId;
  if (workflowTestId !== undefined) updates.workflowTestId = workflowTestId;
  const [row] = await db.update(notesTable).set(updates).where(eq(notesTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/notes/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [row] = await db.delete(notesTable).where(eq(notesTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.sendStatus(204);
});

export default router;
