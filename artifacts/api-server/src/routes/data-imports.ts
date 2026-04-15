import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, dataImportsTable } from "@workspace/db";
import { requireAdmin } from "../middlewares/requireAdmin";

const router: IRouter = Router();

router.get("/imports", async (_req, res): Promise<void> => {
  const rows = await db.select().from(dataImportsTable).orderBy(dataImportsTable.createdAt);
  res.json(rows);
});

router.post("/imports", requireAdmin, async (req, res): Promise<void> => {
  const { name, description, type, status, recordsProcessed, recordsTotal, notes, startedAt, completedAt } = req.body;
  if (!name) { res.status(400).json({ error: "name is required" }); return; }
  const [row] = await db.insert(dataImportsTable).values({ name, description, type: type ?? "other", status: status ?? "pending", recordsProcessed, recordsTotal, notes, startedAt, completedAt }).returning();
  res.status(201).json(row);
});

router.patch("/imports/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const { name, description, type, status, recordsProcessed, recordsTotal, notes, startedAt, completedAt } = req.body;
  const updates: Record<string, any> = {};
  if (name !== undefined) updates.name = name;
  if (description !== undefined) updates.description = description;
  if (type !== undefined) updates.type = type;
  if (status !== undefined) updates.status = status;
  if (recordsProcessed !== undefined) updates.recordsProcessed = recordsProcessed;
  if (recordsTotal !== undefined) updates.recordsTotal = recordsTotal;
  if (notes !== undefined) updates.notes = notes;
  if (startedAt !== undefined) updates.startedAt = startedAt;
  if (completedAt !== undefined) updates.completedAt = completedAt;
  const [row] = await db.update(dataImportsTable).set(updates).where(eq(dataImportsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/imports/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [row] = await db.delete(dataImportsTable).where(eq(dataImportsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.sendStatus(204);
});

export default router;
