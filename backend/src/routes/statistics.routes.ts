import { Router } from "express";
import * as statisticsController from "../controllers/statistics.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { statisticsHistorySchema } from "../schemas/statistics.schema";

const router = Router();

router.use(requireAuth);

router.get("/overview", statisticsController.getOverview);
router.get("/progress", statisticsController.getProgress);
router.get(
  "/history",
  validate(statisticsHistorySchema),
  statisticsController.getHistory
);

export default router;
