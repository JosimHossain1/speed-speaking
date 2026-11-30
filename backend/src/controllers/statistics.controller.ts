import { Request, Response } from "express";
import { Difficulty } from "@prisma/client";
import * as statisticsService from "../services/statistics.service";
import { sendPaginated, sendSuccess } from "../utils/response";
import { asyncHandler } from "../utils/asyncHandler";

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
