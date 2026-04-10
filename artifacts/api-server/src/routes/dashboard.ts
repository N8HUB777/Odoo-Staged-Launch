import { Router, type IRouter } from "express";
import { eq, sql, count, desc } from "drizzle-orm";
import { db, phasesTable, locationsTable, tasksTable, teamMembersTable, activityLogTable } from "@workspace/db";
import {
  GetDashboardSummaryResponse,
  GetPhaseProgressResponse,
  GetRecentActivityResponse,
  GetRecentActivityQueryParams,
  GetLocationStatusBreakdownResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [phaseStats] = await db
    .select({
      total: count(),
      active: count(sql`CASE WHEN ${phasesTable.status} = 'active' THEN 1 END`),
    })
    .from(phasesTable);

  const [locationStats] = await db
    .select({
      total: count(),
      completed: count(sql`CASE WHEN ${locationsTable.status} = 'completed' THEN 1 END`),
      inProgress: count(sql`CASE WHEN ${locationsTable.status} = 'in_progress' THEN 1 END`),
    })
    .from(locationsTable);

  const [taskStats] = await db
    .select({
      total: count(),
      completed: count(sql`CASE WHEN ${tasksTable.status} = 'done' THEN 1 END`),
      blocked: count(sql`CASE WHEN ${tasksTable.status} = 'blocked' THEN 1 END`),
    })
    .from(tasksTable);

  const [teamStats] = await db
    .select({ total: count() })
    .from(teamMembersTable);

  const totalTasks = Number(taskStats.total);
  const completedTasks = Number(taskStats.completed);
  const overallProgress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  const summary = {
    totalPhases: Number(phaseStats.total),
    activePhases: Number(phaseStats.active),
    totalLocations: Number(locationStats.total),
    completedLocations: Number(locationStats.completed),
    inProgressLocations: Number(locationStats.inProgress),
    totalTasks: totalTasks,
    completedTasks: completedTasks,
    blockedTasks: Number(taskStats.blocked),
    overallProgress: Math.round(overallProgress * 10) / 10,
    teamSize: Number(teamStats.total),
  };

  res.json(GetDashboardSummaryResponse.parse(summary));
});

router.get("/dashboard/phase-progress", async (_req, res): Promise<void> => {
  const phases = await db.select().from(phasesTable).orderBy(phasesTable.orderIndex);

  const result = await Promise.all(
    phases.map(async (phase) => {
      const [locStats] = await db
        .select({
          total: count(),
          completed: count(sql`CASE WHEN ${locationsTable.status} = 'completed' THEN 1 END`),
        })
        .from(locationsTable)
        .where(eq(locationsTable.phaseId, phase.id));

      const [taskStatsForPhase] = await db
        .select({
          total: count(),
          completed: count(sql`CASE WHEN ${tasksTable.status} = 'done' THEN 1 END`),
        })
        .from(tasksTable)
        .where(eq(tasksTable.phaseId, phase.id));

      const totalTasks = Number(taskStatsForPhase.total);
      const completedTasks = Number(taskStatsForPhase.completed);

      return {
        phaseId: phase.id,
        phaseName: phase.name,
        totalLocations: Number(locStats.total),
        completedLocations: Number(locStats.completed),
        totalTasks: totalTasks,
        completedTasks: completedTasks,
        progress: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 1000) / 10 : 0,
      };
    })
  );

  res.json(GetPhaseProgressResponse.parse(result));
});

router.get("/dashboard/recent-activity", async (req, res): Promise<void> => {
  const query = GetRecentActivityQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const limit = query.data.limit ?? 10;

  const activities = await db
    .select()
    .from(activityLogTable)
    .orderBy(desc(activityLogTable.createdAt))
    .limit(limit);

  res.json(GetRecentActivityResponse.parse(activities));
});

router.get("/dashboard/location-status-breakdown", async (_req, res): Promise<void> => {
  const breakdown = await db
    .select({
      status: locationsTable.status,
      count: count(),
    })
    .from(locationsTable)
    .groupBy(locationsTable.status);

  const result = breakdown.map((b) => ({
    status: b.status,
    count: Number(b.count),
  }));

  res.json(GetLocationStatusBreakdownResponse.parse(result));
});

export default router;
