import { NextFunction, Request, Response } from "express";
import * as settingsService from "../services/settings.service";
import { sendSuccess } from "../utils/response";

export async function getSettings(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const settings = await settingsService.getUserSettings(req.user!.id);
    return sendSuccess(res, settings);
  } catch (err) {
    return next(err);
  }
}

export async function updateSettings(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const settings = await settingsService.updateUserSettings(
      req.user!.id,
      req.body
    );
    return sendSuccess(res, settings);
  } catch (err) {
    return next(err);
  }
}
