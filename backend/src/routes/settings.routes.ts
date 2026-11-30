import { Router } from "express";
import * as settingsController from "../controllers/settings.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { updateSettingsSchema } from "../schemas/settings.schema";

const router = Router();

router.use(requireAuth);

router.get("/", settingsController.getSettings);
router.put("/", validate(updateSettingsSchema), settingsController.updateSettings);

export default router;
