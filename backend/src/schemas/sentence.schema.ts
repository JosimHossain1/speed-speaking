import { z } from "zod";

const difficultyEnum = z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]);

export const sentenceIdParamSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
});

export const createSentenceSchema = z.object({
  body: z.object({
    topicId: z.string().trim().min(1, "Topic is required"),
    text: z
      .string()
      .trim()
      .min(5, "Sentence must be at least 5 characters")
      .max(500, "Sentence must be 500 characters or fewer"),
    difficulty: difficultyEnum.default("INTERMEDIATE"),
    notes: z.string().trim().max(300).optional(),
  }),
});

export const updateSentenceSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    topicId: z.string().trim().min(1).optional(),
    text: z.string().trim().min(5).max(500).optional(),
    difficulty: difficultyEnum.optional(),
    notes: z.string().trim().max(300).nullable().optional(),
  }),
});
