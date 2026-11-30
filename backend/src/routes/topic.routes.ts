import { Router } from "express";
import * as topicController from "../controllers/topic.controller";
import { optionalAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import {
  listTopicSentencesSchema,
  listTopicsSchema,
  topicIdParamSchema,
} from "../schemas/topic.schema";

const router = Router();

router.get(
  "/",
  optionalAuth,
  validate(listTopicsSchema),
  topicController.getTopics
);
router.get(
  "/:id",
  optionalAuth,
  validate(topicIdParamSchema),
  topicController.getTopicById
);
router.get(
  "/:id/sentences",
  optionalAuth,
  validate(listTopicSentencesSchema),
  topicController.getTopicSentences
);

export default router;
