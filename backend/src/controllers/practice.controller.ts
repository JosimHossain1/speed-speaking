import { Request, Response } from "express";
import * as practiceService from "../services/practice.service";
import { sendPaginated, sendSuccess } from "../utils/response";
import { asyncHandler } from "../utils/asyncHandler";

export const createSession = asyncHandler(
  async (req: Request, res: Response) => {
    const session = await practiceService.createPracticeSession(
      req.user!.id,
      req.body
    );
    return sendSuccess(res, session, 201);
  }
);

export const listSessions = asyncHandler(
  async (req: Request, res: Response) => {
    const { sessions, pagination } = await practiceService.listPracticeSessions(
      req.user!.id,
      req.query as unknown as practiceService.ListSessionsQuery
    );
    return sendPaginated(res, sessions, pagination);
  }
);

export const getSession = asyncHandler(async (req: Request, res: Response) => {
  const session = await practiceService.getPracticeSessionById(
    req.user!.id,
    req.params.id
  );
  return sendSuccess(res, session);
});

export const updateSession = asyncHandler(
  async (req: Request, res: Response) => {
    const session = await practiceService.updatePracticeSession(
      req.user!.id,
      req.params.id,
      req.body
    );
    return sendSuccess(res, session);
  }
);

export const completeSession = asyncHandler(
  async (req: Request, res: Response) => {
    const session = await practiceService.completePracticeSession(
      req.user!.id,
      req.params.id,
      req.body
    );
    return sendSuccess(res, session);
  }
);
