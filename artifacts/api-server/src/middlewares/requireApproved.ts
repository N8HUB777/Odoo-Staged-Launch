import { getAuth } from "@clerk/express";
import { eq } from "drizzle-orm";
import { db, userRolesTable } from "@workspace/db";
import type { Request, Response, NextFunction } from "express";

export const requireApproved = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [userRole] = await db
    .select()
    .from(userRolesTable)
    .where(eq(userRolesTable.clerkUserId, userId));

  if (!userRole || userRole.status === "pending") {
    console.log("[requireApproved] BLOCKED PENDING", { userId, found: !!userRole, status: userRole?.status, url: req.url });
    res.status(403).json({ error: "PENDING_APPROVAL" });
    return;
  }

  if (userRole.status === "denied") {
    console.log("[requireApproved] BLOCKED DENIED", { userId, url: req.url });
    res.status(403).json({ error: "ACCESS_DENIED" });
    return;
  }

  next();
};
