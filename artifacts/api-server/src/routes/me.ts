import { Router, type IRouter } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import { eq } from "drizzle-orm";
import { db, userRolesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/me/role", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  const userId = auth?.userId;

  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [existing] = await db
    .select()
    .from(userRolesTable)
    .where(eq(userRolesTable.clerkUserId, userId));

  if (existing) {
    res.json({ role: existing.role });
    return;
  }

  let userEmail = "";
  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    userEmail =
      user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId)
        ?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? "";
  } catch {
  }

  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const role =
    adminEmail && userEmail && userEmail.toLowerCase().trim() === adminEmail
      ? "admin"
      : "editor";

  await db.insert(userRolesTable).values({
    clerkUserId: userId,
    email: userEmail,
    role,
  });

  res.json({ role });
});

export default router;
