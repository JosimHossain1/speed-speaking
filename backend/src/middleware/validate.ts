import { NextFunction, Request, Response } from "express";
import { AnyZodObject, ZodError } from "zod";
import { Errors } from "../utils/errors";

export function validate(schema: AnyZodObject) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const parsed = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });

      if (parsed.body !== undefined) req.body = parsed.body;
      if (parsed.query !== undefined) req.query = parsed.query;
      if (parsed.params !== undefined) req.params = parsed.params;

      return next();
    } catch (err) {
      if (err instanceof ZodError) {
        const formatted = err.errors.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        }));
        return next(Errors.validation(formatted));
      }
      return next(err);
    }
  };
}
