import { Request, Response } from "express";
import * as authService from "../services/auth.service";
import { sendSuccess } from "../utils/response";
import { asyncHandler } from "../utils/asyncHandler";
import { clearAuthCookie, setAuthCookie } from "../utils/cookies";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { user, token } = await authService.registerUser(req.body);
  setAuthCookie(res, token);
  return sendSuccess(res, { user }, 201);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { user, token } = await authService.loginUser(req.body);
  setAuthCookie(res, token);
  return sendSuccess(res, { user });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (req.user?.id) {
    await authService.revokeUserTokens(req.user.id);
  }
  clearAuthCookie(res);
  return sendSuccess(res, { message: "Logged out successfully" });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.getCurrentUser(req.user!.id);
  return sendSuccess(res, { user });
});

export const updateProfile = asyncHandler(
  async (req: Request, res: Response) => {
    const { user, rotatedToken } = await authService.updateUserProfile(
      req.user!.id,
      req.body
    );
    if (rotatedToken) {
      setAuthCookie(res, rotatedToken);
    }
    return sendSuccess(res, { user });
  }
);

export const forgotPassword = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await authService.requestPasswordReset(req.body.email);
    return sendSuccess(res, result);
  }
);

export const resetPassword = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await authService.resetUserPassword(
      req.body.token,
      req.body.newPassword
    );
    clearAuthCookie(res);
    return sendSuccess(res, result);
  }
);
