import { Router } from "express";
import * as practiceController from "../controllers/practice.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import {
  completeSessionSchema,
  createSessionSchema,
  listSessionsSchema,
  sessionIdParamSchema,
  updateSessionSchema,
} from "../schemas/practice.schema";

const router = Router();

router.use(requireAuth);

router.post(
  "/sessions",
  validate(createSessionSchema),
  practiceController.createSession
);
router.get(
  "/sessions",
  validate(listSessionsSchema),
  practiceController.listSessions
);
router.get(
  "/sessions/:id",
  validate(sessionIdParamSchema),
  practiceController.getSession
);
router.patch(
  "/sessions/:id",
  validate(updateSessionSchema),
  practiceController.updateSession
);
router.post(
  "/sessions/:id/complete",
  validate(completeSessionSchema),
  practiceController.completeSession
);

export default router;
