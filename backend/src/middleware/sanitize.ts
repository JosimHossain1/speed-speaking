import { NextFunction, Request, Response } from "express";

// Strips null bytes and non-printable ASCII control characters (preserving tabs/newlines)
const UNSAFE_CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function sanitizeValue(value: unknown): unknown {
  if (typeof value === "string") {
    return value.replace(UNSAFE_CONTROL_CHARS, "");
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value !== null && typeof value === "object") {
    const cleaned: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      // Prevent prototype pollution keys
      if (key === "__proto__" || key === "constructor" || key === "prototype") {
        continue;
      }
      cleaned[key] = sanitizeValue(val);
    }
    return cleaned;
  }
  return value;
}

export function sanitizeInput(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === "object") {
    req.query = sanitizeValue(req.query) as Request["query"];
  }
  if (req.params && typeof req.params === "object") {
    req.params = sanitizeValue(req.params) as Request["params"];
  }
  return next();
}
