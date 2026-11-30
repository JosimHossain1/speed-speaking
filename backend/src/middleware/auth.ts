import { NextFunction, Request, Response } from "express";
import { verifyToken } from "../utils/jwt";
import { Errors } from "../utils/errors";
import { prisma } from "../config/prisma";

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return null;
  }
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(Errors.unauthorized("Missing or invalid authorization header"));
    }

    const payload = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true },
    });

    if (!user) {
      return next(Errors.unauthorized("User account no longer exists"));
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
    const token = extractBearerToken(req);
    if (!token) {
      return next();
    }

    const payload = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true },
    });

    if (user) {
      req.user = user;
    }
    return next();
  } catch {
    // Invalid optional token is treated as unauthenticated guest
    return next();
  }
}
