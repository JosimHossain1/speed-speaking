import { NextFunction, Request, Response } from "express";
import * as statisticsService from "../services/statistics.service";
import { sendPaginated, sendSuccess } from "../utils/response";
import { Difficulty } from "@prisma/client";

export async function getOverview(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const overview = await statisticsService.getStatisticsOverview(req.user!.id);
    return sendSuccess(res, overview);
  } catch (err) {
    return next(err);
  }
}

export async function getProgress(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const progress = await statisticsService.getStatisticsProgress(req.user!.id);
    return sendSuccess(res, progress);
  } catch (err) {
    return next(err);
  }
}

export async function getHistory(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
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
  } catch (err) {
    return next(err);
  }
}
