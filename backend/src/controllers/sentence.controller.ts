import { Request, Response } from "express";
import * as sentenceService from "../services/sentence.service";
import { sendSuccess } from "../utils/response";
import { asyncHandler } from "../utils/asyncHandler";

export const getSentence = asyncHandler(async (req: Request, res: Response) => {
  const sentence = await sentenceService.getSentenceById(
    req.params.id,
    req.user?.id
  );
  return sendSuccess(res, sentence);
});

export const createSentence = asyncHandler(
  async (req: Request, res: Response) => {
    const sentence = await sentenceService.createCustomSentence(
      req.user!.id,
      req.body
    );
    return sendSuccess(res, sentence, 201);
  }
);

export const updateSentence = asyncHandler(
  async (req: Request, res: Response) => {
    const sentence = await sentenceService.updateCustomSentence(
      req.user!.id,
      req.params.id,
      req.body
    );
    return sendSuccess(res, sentence);
  }
);

export const deleteSentence = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await sentenceService.deleteCustomSentence(
      req.user!.id,
      req.params.id
    );
    return sendSuccess(res, result);
  }
);
