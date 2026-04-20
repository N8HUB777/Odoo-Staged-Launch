import { Router, type IRouter } from "express";
import { eq, ne, and } from "drizzle-orm";
import { db, userRolesTable } from "@workspace/db";
import { requireAdmin } from "../middlewares/requireAdmin";

const router: IRouter = Router();

router.get("/admin/users", requireAdmin, async (_req, res): Promise<void> => {
  const users = await db
    .select()
    .from(userRolesTable)
    .where(and(ne(userRolesTable.role, "admin"), eq(userRolesTable.notificationDismissed, false)))
    .orderBy(userRolesTable.createdAt);
  res.json(users);
});

router.patch("/admin/users/:clerkUserId/approve", requireAdmin, async (req, res): Promise<void> => {
  const { clerkUserId } = req.params;
  const [user] = await db
    .update(userRolesTable)
    .set({ status: "approved" })
    .where(eq(userRolesTable.clerkUserId, clerkUserId))
    .returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json(user);
});

router.patch("/admin/users/:clerkUserId/deny", requireAdmin, async (req, res): Promise<void> => {
  const { clerkUserId } = req.params;
  const [user] = await db
    .update(userRolesTable)
    .set({ status: "denied" })
    .where(eq(userRolesTable.clerkUserId, clerkUserId))
    .returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json(user);
});

router.delete("/admin/users/:clerkUserId", requireAdmin, async (req, res): Promise<void> => {
  const { clerkUserId } = req.params;
  const [user] = await db
    .update(userRolesTable)
    .set({ notificationDismissed: true })
    .where(eq(userRolesTable.clerkUserId, clerkUserId))
    .returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.sendStatus(204);
});

export default router;
