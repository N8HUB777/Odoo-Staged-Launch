import { getAuth } from "@clerk/express";
import { eq } from "drizzle-orm";
import { db, userRolesTable } from "@workspace/db";
import type { Request, Response, NextFunction } from "express";

export const requireAdmin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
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

  if (!userRole || userRole.role !== "admin") {
    res.status(403).json({ error: "Forbidden: admin access required" });
    return;
  }

  next();
};
