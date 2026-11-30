import { Request, Response } from "express";
import { env } from "../config/env";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: "lax",
    path: "/",
    maxAge: SEVEN_DAYS_MS,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: "lax",
    path: "/",
  });
}

export function extractAuthToken(req: Request): {
  token: string | null;
  source: "cookie" | "bearer" | null;
} {
  const cookieToken = req.cookies?.[env.cookieName];
  if (typeof cookieToken === "string" && cookieToken.trim().length > 0) {
    return { token: cookieToken.trim(), source: "cookie" };
  }

  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    const bearer = header.slice(7).trim();
    if (bearer.length > 0) {
      return { token: bearer, source: "bearer" };
    }
  }

  return { token: null, source: null };
}
