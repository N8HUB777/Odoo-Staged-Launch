import { Router, type IRouter } from "express";
import { eq, and, type SQL } from "drizzle-orm";
import { db, locationsTable } from "@workspace/db";
import {
  CreateLocationBody,
  GetLocationParams,
  GetLocationResponse,
  UpdateLocationParams,
  UpdateLocationBody,
  UpdateLocationResponse,
  DeleteLocationParams,
  ListLocationsResponse,
  ListLocationsQueryParams,
} from "@workspace/api-zod";
import { requireAdmin } from "../middlewares/requireAdmin";

const router: IRouter = Router();

router.get("/locations", async (req, res): Promise<void> => {
  const query = ListLocationsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const conditions: SQL[] = [];
  if (query.data.phaseId != null) {
    conditions.push(eq(locationsTable.phaseId, query.data.phaseId));
  }
  if (query.data.status != null) {
    conditions.push(eq(locationsTable.status, query.data.status));
  }

  const locations = await db
    .select()
    .from(locationsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(locationsTable.createdAt);

  res.json(ListLocationsResponse.parse(locations));
});

router.post("/locations", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateLocationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [location] = await db.insert(locationsTable).values(parsed.data).returning();
  res.status(201).json(GetLocationResponse.parse(location));
});

router.get("/locations/:id", async (req, res): Promise<void> => {
  const params = GetLocationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [location] = await db
    .select()
    .from(locationsTable)
    .where(eq(locationsTable.id, params.data.id));

  if (!location) {
    res.status(404).json({ error: "Location not found" });
    return;
  }

  res.json(GetLocationResponse.parse(location));
});

router.patch("/locations/:id", async (req, res): Promise<void> => {
  const params = UpdateLocationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateLocationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [location] = await db
    .update(locationsTable)
    .set(parsed.data)
    .where(eq(locationsTable.id, params.data.id))
    .returning();

  if (!location) {
    res.status(404).json({ error: "Location not found" });
    return;
  }

  res.json(UpdateLocationResponse.parse(location));
});

router.delete("/locations/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteLocationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [location] = await db
    .delete(locationsTable)
    .where(eq(locationsTable.id, params.data.id))
    .returning();

  if (!location) {
    res.status(404).json({ error: "Location not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
