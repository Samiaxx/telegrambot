import { Router, type IRouter } from "express";
import { getBotStatus } from "../lib/telegram";
import { triggerManual } from "../lib/scheduler";

const router: IRouter = Router();

router.get("/bot/status", async (_req, res): Promise<void> => {
  res.json(getBotStatus());
});

router.post("/bot/trigger", async (_req, res): Promise<void> => {
  const postsQueued = await triggerManual();
  res.json({
    message: `Manual fetch triggered. ${postsQueued} post(s) published.`,
    postsQueued,
  });
});

export default router;
