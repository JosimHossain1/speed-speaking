import { z } from "zod";

const difficultyEnum = z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]);

const roundInputSchema = z.object({
  roundNumber: z.number().int().min(1).max(100000),
  wordDurationMs: z.number().int().min(1).max(10000),
  wordsDisplayed: z.number().int().min(0).max(500),
  completed: z.boolean().default(true),
  durationMs: z.number().int().min(0).max(3600000).default(0),
});

export const createSessionSchema = z.object({
  body: z
    .object({
      topicId: z.string().trim().min(1).optional().nullable(),
      sentenceId: z.string().trim().min(1).optional().nullable(),
      userSentenceId: z.string().trim().min(1).optional().nullable(),
      sentenceText: z.string().trim().min(3).max(500),
      initialDurationMs: z.number().int().min(1).max(10000),
      reductionMs: z.number().int().min(0).max(2000),
      minDurationMs: z.number().int().min(1).max(5000),
      maxRounds: z.number().int().min(1).max(1000),
      difficulty: difficultyEnum.default("INTERMEDIATE"),
    })
    .refine((data) => data.minDurationMs <= data.initialDurationMs, {
      message: "Minimum duration cannot exceed initial duration",
      path: ["minDurationMs"],
    }),
});

export const listSessionsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(15),
    topicId: z.string().trim().optional(),
    difficulty: difficultyEnum.optional(),
    status: z.enum(["IN_PROGRESS", "COMPLETED", "ABANDONED"]).optional(),
  }),
});

export const sessionIdParamSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
});

export const updateSessionSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    completedRounds: z.number().int().min(0).max(100000).optional(),
    totalWordsDisplayed: z.number().int().min(0).max(1000000).optional(),
    fastestIntervalMs: z.number().int().min(1).max(10000).optional().nullable(),
    totalDurationMs: z.number().int().min(0).max(86400000).optional(),
    status: z.enum(["IN_PROGRESS", "COMPLETED", "ABANDONED"]).optional(),
    rounds: z.array(roundInputSchema).max(200).optional(),
  }),
});

export const completeSessionSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    completedRounds: z.number().int().min(0).max(100000),
    totalWordsDisplayed: z.number().int().min(0).max(1000000),
    fastestIntervalMs: z.number().int().min(1).max(10000).nullable().optional(),
    totalDurationMs: z.number().int().min(0).max(86400000),
    status: z.enum(["COMPLETED", "ABANDONED"]).default("COMPLETED"),
    rounds: z.array(roundInputSchema).max(200).default([]),
  }),
});
