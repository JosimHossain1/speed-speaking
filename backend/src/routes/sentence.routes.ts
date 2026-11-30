import { Router } from "express";
import * as sentenceController from "../controllers/sentence.controller";
import { optionalAuth, requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import {
  createSentenceSchema,
  sentenceIdParamSchema,
  updateSentenceSchema,
} from "../schemas/sentence.schema";

const router = Router();

router.get(
  "/:id",
  optionalAuth,
  validate(sentenceIdParamSchema),
  sentenceController.getSentence
);
router.post(
  "/",
  requireAuth,
  validate(createSentenceSchema),
  sentenceController.createSentence
);
router.put(
  "/:id",
  requireAuth,
  validate(updateSentenceSchema),
  sentenceController.updateSentence
);
router.delete(
  "/:id",
  requireAuth,
  validate(sentenceIdParamSchema),
  sentenceController.deleteSentence
);

export default router;
