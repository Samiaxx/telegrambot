import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import sourcesRouter from "./sources";
import channelsRouter from "./channels";
import schedulesRouter from "./schedules";
import postsRouter from "./posts";
import settingsRouter from "./settings";
import botRouter from "./bot";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(sourcesRouter);
router.use(channelsRouter);
router.use(schedulesRouter);
router.use(postsRouter);
router.use(settingsRouter);
router.use(botRouter);

export default router;
