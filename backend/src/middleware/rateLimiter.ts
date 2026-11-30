import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/errors";
import { env } from "../config/env";

interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
  message?: string;
  skipInTest?: boolean;
}

interface BucketEntry {
  timestamps: number[];
}

/**
 * Reusable sliding-window in-memory rate limiter middleware factory.
 * Adds standard RateLimit-* headers and rejects excess requests with HTTP 429.
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const buckets = new Map<string, BucketEntry>();

  // Periodically prune expired buckets to avoid memory growth
  const pruneInterval = setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [key, bucket] of buckets.entries()) {
      bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
      if (bucket.timestamps.length === 0) {
        buckets.delete(key);
      }
    }
  }, Math.max(options.windowMs, 30_000));
  pruneInterval.unref?.();

  return (req: Request, res: Response, next: NextFunction) => {
    if (options.skipInTest && env.isTest) {
      return next();
    }

    const clientIp =
      req.ip ||
      (typeof req.headers["x-forwarded-for"] === "string"
        ? req.headers["x-forwarded-for"].split(",")[0]?.trim()
        : undefined) ||
      req.socket.remoteAddress ||
      "unknown";

    const key = `${options.keyPrefix}:${clientIp}`;
    const now = Date.now();
    const cutoff = now - options.windowMs;

    const bucket = buckets.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

    if (bucket.timestamps.length >= options.maxRequests) {
      const oldest = bucket.timestamps[0] ?? now;
      const retryAfterSec = Math.max(
        1,
        Math.ceil((oldest + options.windowMs - now) / 1000)
      );
      res.setHeader("Retry-After", String(retryAfterSec));
      return next(
        new AppError(
          429,
          "RATE_LIMIT_EXCEEDED",
          options.message ?? "Too many requests. Please try again shortly."
        )
      );
    }

    bucket.timestamps.push(now);
    buckets.set(key, bucket);

    res.setHeader("X-RateLimit-Limit", String(options.maxRequests));
    res.setHeader(
      "X-RateLimit-Remaining",
      String(Math.max(0, options.maxRequests - bucket.timestamps.length))
    );

    return next();
  };
}

export const apiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 120,
  keyPrefix: "api",
  skipInTest: true,
});

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
  keyPrefix: "auth",
  message: "Too many authentication attempts. Please wait a few minutes.",
  skipInTest: true,
});
