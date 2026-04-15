import { Router, type IRouter } from "express";
import healthRouter from "./health";
import meRouter from "./me";
import phasesRouter from "./phases";
import locationsRouter from "./locations";
import tasksRouter from "./tasks";
import teamRouter from "./team";
import dashboardRouter from "./dashboard";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.use(healthRouter);
router.use(requireAuth);
router.use(meRouter);
router.use(phasesRouter);
router.use(locationsRouter);
router.use(tasksRouter);
router.use(teamRouter);
router.use(dashboardRouter);

export default router;
