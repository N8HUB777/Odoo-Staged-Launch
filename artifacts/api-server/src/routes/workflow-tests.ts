import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, workflowTestsTable } from "@workspace/db";
import { requireAdmin } from "../middlewares/requireAdmin";

const router: IRouter = Router();

router.get("/workflow-tests", async (_req, res): Promise<void> => {
  const rows = await db.select().from(workflowTestsTable).orderBy(workflowTestsTable.createdAt);
  res.json(rows);
});

router.post("/workflow-tests", requireAdmin, async (req, res): Promise<void> => {
  const { name, description, category, status, tester, notes, locationId, phaseId, testedAt } = req.body;
  if (!name) { res.status(400).json({ error: "name is required" }); return; }
  const [row] = await db.insert(workflowTestsTable).values({ name, description, category: category ?? "other", status: status ?? "pending", tester, notes, locationId, phaseId, testedAt }).returning();
  res.status(201).json(row);
});

router.patch("/workflow-tests/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const { name, description, category, status, tester, notes, locationId, phaseId, testedAt } = req.body;
  const updates: Record<string, any> = {};
  if (name !== undefined) updates.name = name;
  if (description !== undefined) updates.description = description;
  if (category !== undefined) updates.category = category;
  if (status !== undefined) updates.status = status;
  if (tester !== undefined) updates.tester = tester;
  if (notes !== undefined) updates.notes = notes;
  if (locationId !== undefined) updates.locationId = locationId;
  if (phaseId !== undefined) updates.phaseId = phaseId;
  if (testedAt !== undefined) updates.testedAt = testedAt;
  const [row] = await db.update(workflowTestsTable).set(updates).where(eq(workflowTestsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/workflow-tests/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [row] = await db.delete(workflowTestsTable).where(eq(workflowTestsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.sendStatus(204);
});

export default router;
