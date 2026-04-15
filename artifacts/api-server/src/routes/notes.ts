import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, notesTable } from "@workspace/db";
import { requireAdmin } from "../middlewares/requireAdmin";

const router: IRouter = Router();

router.get("/notes", async (_req, res): Promise<void> => {
  const rows = await db.select().from(notesTable).orderBy(notesTable.updatedAt);
  res.json(rows.reverse());
});

router.post("/notes", requireAdmin, async (req, res): Promise<void> => {
  const { title, content, author, phaseId } = req.body;
  if (!title) { res.status(400).json({ error: "title is required" }); return; }
  const [row] = await db.insert(notesTable).values({ title, content: content ?? "", author, phaseId }).returning();
  res.status(201).json(row);
});

router.patch("/notes/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const { title, content, author, phaseId } = req.body;
  const updates: Record<string, any> = { updatedAt: sql`now()` };
  if (title !== undefined) updates.title = title;
  if (content !== undefined) updates.content = content;
  if (author !== undefined) updates.author = author;
  if (phaseId !== undefined) updates.phaseId = phaseId;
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
