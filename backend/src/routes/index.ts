import { Router } from "express";
import authRoutes from "./auth.routes";
import topicRoutes from "./topic.routes";
import sentenceRoutes from "./sentence.routes";
import practiceRoutes from "./practice.routes";
import statisticsRoutes from "./statistics.routes";
import settingsRoutes from "./settings.routes";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({
    success: true,
    data: {
      status: "ok",
      service: "speed-speaking-api",
      timestamp: new Date().toISOString(),
    },
  });
});

router.use("/auth", authRoutes);
router.use("/topics", topicRoutes);
router.use("/sentences", sentenceRoutes);
router.use("/practice", practiceRoutes);
router.use("/statistics", statisticsRoutes);
router.use("/settings", settingsRoutes);

export default router;
