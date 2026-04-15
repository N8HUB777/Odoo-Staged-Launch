import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, phasesTable } from "@workspace/db";
import {
  CreatePhaseBody,
  GetPhaseParams,
  GetPhaseResponse,
  UpdatePhaseParams,
  UpdatePhaseBody,
  UpdatePhaseResponse,
  DeletePhaseParams,
  ListPhasesResponse,
} from "@workspace/api-zod";
import { requireAdmin } from "../middlewares/requireAdmin";

const router: IRouter = Router();

router.get("/phases", async (_req, res): Promise<void> => {
  const phases = await db
    .select()
    .from(phasesTable)
    .orderBy(phasesTable.orderIndex);
  res.json(ListPhasesResponse.parse(phases));
});

router.post("/phases", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreatePhaseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [phase] = await db.insert(phasesTable).values(parsed.data).returning();
  res.status(201).json(GetPhaseResponse.parse(phase));
});

router.get("/phases/:id", async (req, res): Promise<void> => {
  const params = GetPhaseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [phase] = await db
    .select()
    .from(phasesTable)
    .where(eq(phasesTable.id, params.data.id));

  if (!phase) {
    res.status(404).json({ error: "Phase not found" });
    return;
  }

  res.json(GetPhaseResponse.parse(phase));
});

router.patch("/phases/:id", async (req, res): Promise<void> => {
  const params = UpdatePhaseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdatePhaseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [phase] = await db
    .update(phasesTable)
    .set(parsed.data)
    .where(eq(phasesTable.id, params.data.id))
    .returning();

  if (!phase) {
    res.status(404).json({ error: "Phase not found" });
    return;
  }

  res.json(UpdatePhaseResponse.parse(phase));
});

router.delete("/phases/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeletePhaseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [phase] = await db
    .delete(phasesTable)
    .where(eq(phasesTable.id, params.data.id))
    .returning();

  if (!phase) {
    res.status(404).json({ error: "Phase not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
