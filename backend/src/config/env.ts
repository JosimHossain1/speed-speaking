import dotenv from "dotenv";

dotenv.config();

const DEFAULT_DEV_SECRET = "speed-speaking-dev-secret-change-me";

function requireEnv(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const nodeEnv = process.env.NODE_ENV ?? "development";
const isProd = nodeEnv === "production";
const jwtSecret = requireEnv("JWT_SECRET", isProd ? undefined : DEFAULT_DEV_SECRET);

if (isProd && (jwtSecret.length < 32 || jwtSecret === DEFAULT_DEV_SECRET)) {
  throw new Error(
    "JWT_SECRET must be at least 32 random characters in production."
  );
}

const corsOriginRaw = process.env.CORS_ORIGIN ?? "http://localhost:3000";

export const env = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv,
  isProd,
  isTest: nodeEnv === "test",
  databaseUrl: requireEnv("DATABASE_URL"),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  cookieName: process.env.AUTH_COOKIE_NAME ?? "cadence_session",
  allowedOrigins: corsOriginRaw
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
};
