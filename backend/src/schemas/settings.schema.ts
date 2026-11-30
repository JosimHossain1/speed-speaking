import { z } from "zod";

export const updateSettingsSchema = z.object({
  body: z
    .object({
      defaultDifficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).optional(),
      preferredInitialDurationMs: z.number().int().min(300).max(10000).optional(),
      speedReductionMs: z.number().int().min(0).max(1000).optional(),
      minDurationMs: z.number().int().min(150).max(5000).optional(),
      maxRounds: z.number().int().min(1).max(100).optional(),
      theme: z.enum(["SYSTEM", "LIGHT", "DARK"]).optional(),
    })
    .refine(
      (data) => {
        if (
          data.preferredInitialDurationMs !== undefined &&
          data.minDurationMs !== undefined
        ) {
          return data.minDurationMs <= data.preferredInitialDurationMs;
        }
        return true;
      },
      {
        message: "Minimum word duration cannot exceed initial duration",
        path: ["minDurationMs"],
      }
    ),
});
