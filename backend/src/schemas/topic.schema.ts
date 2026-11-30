import { z } from "zod";

const difficultyEnum = z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]);

export const listTopicsSchema = z.object({
  query: z.object({
    search: z.string().trim().max(100).optional(),
    difficulty: difficultyEnum.optional(),
  }),
});

export const topicIdParamSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
});

export const listTopicSentencesSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  query: z.object({
    difficulty: difficultyEnum.optional(),
    length: z.enum(["short", "medium", "long"]).optional(),
    minWords: z.coerce.number().int().min(1).max(100).optional(),
    maxWords: z.coerce.number().int().min(1).max(100).optional(),
    random: z
      .enum(["true", "false"])
      .transform((v) => v === "true")
      .optional(),
  }),
});
