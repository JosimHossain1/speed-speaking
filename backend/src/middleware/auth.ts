import { NextFunction, Request, Response } from "express";
import { verifyToken } from "../utils/jwt";
import { Errors } from "../utils/errors";
import { prisma } from "../config/prisma";
import { extractAuthToken } from "../utils/cookies";

async function resolveVerifiedUser(req: Request) {
  const { token } = extractAuthToken(req);
  if (!token) return null;

  const payload = verifyToken(token);
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, name: true, tokenVersion: true },
  });

  if (!user || user.tokenVersion !== payload.ver) {
    return null;
  }

  return { id: user.id, email: user.email, name: user.name };
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  try {
    const user = await resolveVerifiedUser(req);
    if (!user) {
      return next(Errors.unauthorized("Invalid or expired authentication session"));
    }
    req.user = user;
    return next();
  } catch {
    return next(Errors.unauthorized("Invalid or expired authentication token"));
  }
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  try {
    const user = await resolveVerifiedUser(req);
    if (user) {
      req.user = user;
    }
    return next();
  } catch {
    return next();
  }
}
