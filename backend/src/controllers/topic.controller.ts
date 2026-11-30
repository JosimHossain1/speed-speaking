import { NextFunction, Request, Response } from "express";
import * as topicService from "../services/topic.service";
import { sendSuccess } from "../utils/response";

export async function getTopics(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const topics = await topicService.listTopics(
      req.query as topicService.ListTopicsQuery,
      req.user?.id
    );
    return sendSuccess(res, topics);
  } catch (err) {
    return next(err);
  }
}

export async function getTopicById(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const topic = await topicService.findTopicByIdOrSlug(req.params.id);
    return sendSuccess(res, topic);
  } catch (err) {
    return next(err);
  }
}

export async function getTopicSentences(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await topicService.listSentencesForTopic(
      req.params.id,
      req.query as unknown as topicService.ListTopicSentencesQuery,
      req.user?.id
    );
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}
