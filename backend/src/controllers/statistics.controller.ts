import { Request, Response } from "express";
import { Difficulty } from "@prisma/client";
import * as statisticsService from "../services/statistics.service";
import { sendPaginated, sendSuccess } from "../utils/response";
import { asyncHandler } from "../utils/asyncHandler";
import { Errors } from "../utils/errors";

export const getOverview = asyncHandler(async (req: Request, res: Response) => {
  const overview = await statisticsService.getStatisticsOverview(req.user!.id);
  return sendSuccess(res, overview);
});

export const getProgress = asyncHandler(async (req: Request, res: Response) => {
  const progress = await statisticsService.getStatisticsProgress(req.user!.id);
  return sendSuccess(res, progress);
});

export const getHistory = asyncHandler(async (req: Request, res: Response) => {
  const query = req.query as unknown as {
    page: number;
    limit: number;
    topicId?: string;
    difficulty?: Difficulty;
  };
  const { items, pagination } = await statisticsService.getStatisticsHistory(
    req.user!.id,
    query
  );
  return sendPaginated(res, items, pagination);
});

export const getDailySprint = asyncHandler(
  async (_req: Request, res: Response) => {
    const sprint = await statisticsService.getDailyFluencySprint();
    return sendSuccess(res, sprint);
  }
);

export const getPersonalBest = asyncHandler(
  async (req: Request, res: Response) => {
    const text = typeof req.query.sentence === "string" ? req.query.sentence : "";
    if (text.trim().length < 2) {
      throw Errors.badRequest("Query parameter 'sentence' is required");
    }
    const result = await statisticsService.getSentencePersonalBest(
      req.user!.id,
      text
    );
    return sendSuccess(res, result);
  }
);
