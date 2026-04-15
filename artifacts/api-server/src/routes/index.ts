import { Router, type IRouter } from "express";
import healthRouter from "./health";
import meRouter from "./me";
import adminRouter from "./admin";
import phasesRouter from "./phases";
import locationsRouter from "./locations";
import tasksRouter from "./tasks";
import teamRouter from "./team";
import dashboardRouter from "./dashboard";
import dataImportsRouter from "./data-imports";
import workflowTestsRouter from "./workflow-tests";
import notesRouter from "./notes";
import { requireAuth } from "../middlewares/requireAuth";
import { requireApproved } from "../middlewares/requireApproved";

const router: IRouter = Router();

router.use(healthRouter);
router.use(requireAuth);
router.use(meRouter);
router.use(adminRouter);
router.use(requireApproved);
router.use(phasesRouter);
router.use(locationsRouter);
router.use(tasksRouter);
router.use(teamRouter);
router.use(dashboardRouter);
router.use(dataImportsRouter);
router.use(workflowTestsRouter);
router.use(notesRouter);

export default router;
