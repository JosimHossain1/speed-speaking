import { NextFunction, Request, Response } from "express";
import * as sentenceService from "../services/sentence.service";
import { sendSuccess } from "../utils/response";

export async function getSentence(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const sentence = await sentenceService.getSentenceById(
      req.params.id,
      req.user?.id
    );
    return sendSuccess(res, sentence);
  } catch (err) {
    return next(err);
  }
}

export async function createSentence(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const sentence = await sentenceService.createCustomSentence(
      req.user!.id,
      req.body
    );
    return sendSuccess(res, sentence, 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateSentence(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const sentence = await sentenceService.updateCustomSentence(
      req.user!.id,
      req.params.id,
      req.body
    );
    return sendSuccess(res, sentence);
  } catch (err) {
    return next(err);
  }
}

export async function deleteSentence(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await sentenceService.deleteCustomSentence(
      req.user!.id,
      req.params.id
    );
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}
