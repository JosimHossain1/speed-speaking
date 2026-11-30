import { Request, Response } from "express";
import * as topicService from "../services/topic.service";
import { sendSuccess } from "../utils/response";
import { asyncHandler } from "../utils/asyncHandler";

export const getTopics = asyncHandler(async (req: Request, res: Response) => {
  const topics = await topicService.listTopics(
    req.query as topicService.ListTopicsQuery,
    req.user?.id
  );
  return sendSuccess(res, topics);
});

export const getTopicById = asyncHandler(
  async (req: Request, res: Response) => {
    const topic = await topicService.findTopicByIdOrSlug(req.params.id);
    return sendSuccess(res, topic);
  }
);

export const getTopicSentences = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await topicService.listSentencesForTopic(
      req.params.id,
      req.query as unknown as topicService.ListTopicSentencesQuery,
      req.user?.id
    );
    return sendSuccess(res, data);
  }
);
