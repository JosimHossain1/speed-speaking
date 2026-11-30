import { Router } from "express";
import * as statisticsController from "../controllers/statistics.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { statisticsHistorySchema } from "../schemas/statistics.schema";

const router = Router();

// Publicly accessible so guests can also run the 3-Minute Daily Fluency Sprint
router.get("/daily-sprint", statisticsController.getDailySprint);

router.use(requireAuth);

router.get("/overview", statisticsController.getOverview);
router.get("/progress", statisticsController.getProgress);
router.get(
  "/history",
  validate(statisticsHistorySchema),
  statisticsController.getHistory
);
router.get("/personal-best", statisticsController.getPersonalBest);

export default router;
