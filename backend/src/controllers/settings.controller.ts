import { Request, Response } from "express";
import * as settingsService from "../services/settings.service";
import { sendSuccess } from "../utils/response";
import { asyncHandler } from "../utils/asyncHandler";

export const getSettings = asyncHandler(async (req: Request, res: Response) => {
  const settings = await settingsService.getUserSettings(req.user!.id);
  return sendSuccess(res, settings);
});

export const updateSettings = asyncHandler(
  async (req: Request, res: Response) => {
    const settings = await settingsService.updateUserSettings(
      req.user!.id,
      req.body
    );
    return sendSuccess(res, settings);
  }
);
