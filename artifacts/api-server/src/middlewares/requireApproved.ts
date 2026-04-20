import { getAuth } from "@clerk/express";
import { eq } from "drizzle-orm";
import { db, userRolesTable } from "@workspace/db";
import type { Request, Response, NextFunction } from "express";
import { logger } from "../lib/logger";

export const requireApproved = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const auth = getAuth(req);
  const userId = auth?.userId;
  logger.info({ userId, url: req.url, hasAuth: !!auth }, "[requireApproved] entered");
  if (!userId) {
    logger.warn({ url: req.url }, "[requireApproved] no userId -> 401");
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [userRole] = await db
    .select()
    .from(userRolesTable)
    .where(eq(userRolesTable.clerkUserId, userId));

  logger.info({ userId, found: !!userRole, role: userRole?.role, status: userRole?.status, url: req.url }, "[requireApproved] db lookup");

  if (!userRole || userRole.status === "pending") {
    res.status(403).json({ error: "PENDING_APPROVAL" });
    return;
  }

  if (userRole.status === "denied") {
    res.status(403).json({ error: "ACCESS_DENIED" });
    return;
  }

  next();
};
