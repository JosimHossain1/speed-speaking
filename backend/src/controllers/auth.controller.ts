import { NextFunction, Request, Response } from "express";
import * as authService from "../services/auth.service";
import { sendSuccess } from "../utils/response";

export async function register(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await authService.registerUser(req.body);
    return sendSuccess(res, result, 201);
  } catch (err) {
    return next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.loginUser(req.body);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function logout(_req: Request, res: Response) {
  // Stateless JWT logout; clients clear stored credentials
  return sendSuccess(res, { message: "Logged out successfully" });
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await authService.getCurrentUser(req.user!.id);
    return sendSuccess(res, { user });
  } catch (err) {
    return next(err);
  }
}

export async function updateProfile(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const user = await authService.updateUserProfile(req.user!.id, req.body);
    return sendSuccess(res, { user });
  } catch (err) {
    return next(err);
  }
}

export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await authService.requestPasswordReset(req.body.email);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function resetPassword(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await authService.resetUserPassword(
      req.body.token,
      req.body.newPassword
    );
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}
