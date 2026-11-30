import { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { Errors } from "../utils/errors";
import { extractAuthToken } from "../utils/cookies";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Defense-in-depth CSRF protection for cookie-authenticated mutating requests.
 * Verifies:
 * 1. Origin header (when present) matches configured CORS allowed origins.
 * 2. Custom `X-Requested-With` header is present when authenticating via cookie
 *    (cross-site HTML forms cannot attach custom headers without CORS preflight).
 */
export function csrfProtection(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
    return next();
  }

  const origin = req.headers.origin;
  if (origin && !env.allowedOrigins.includes(origin)) {
    return next(Errors.forbidden("Blocked request from unauthorized origin"));
  }

  const { source } = extractAuthToken(req);
  if (source === "cookie") {
    const requestedWith = req.headers["x-requested-with"];
    if (requestedWith !== "XMLHttpRequest") {
      return next(
        Errors.forbidden("Missing required CSRF protection header")
      );
    }
  }

  return next();
}
