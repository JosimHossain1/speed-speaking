import { NextFunction, Request, Response } from "express";
import * as practiceService from "../services/practice.service";
import { sendPaginated, sendSuccess } from "../utils/response";

export async function createSession(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const session = await practiceService.createPracticeSession(
      req.user!.id,
      req.body
    );
    return sendSuccess(res, session, 201);
  } catch (err) {
    return next(err);
  }
}

export async function listSessions(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { sessions, pagination } = await practiceService.listPracticeSessions(
      req.user!.id,
      req.query as unknown as practiceService.ListSessionsQuery
    );
    return sendPaginated(res, sessions, pagination);
  } catch (err) {
    return next(err);
  }
}

export async function getSession(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const session = await practiceService.getPracticeSessionById(
      req.user!.id,
      req.params.id
    );
    return sendSuccess(res, session);
  } catch (err) {
    return next(err);
  }
}

export async function updateSession(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const session = await practiceService.updatePracticeSession(
      req.user!.id,
      req.params.id,
      req.body
    );
    return sendSuccess(res, session);
  } catch (err) {
    return next(err);
  }
}

export async function completeSession(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const session = await practiceService.completePracticeSession(
      req.user!.id,
      req.params.id,
      req.body
    );
    return sendSuccess(res, session);
  } catch (err) {
    return next(err);
  }
}
