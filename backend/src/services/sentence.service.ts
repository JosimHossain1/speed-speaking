import { Difficulty } from "@prisma/client";
import { prisma } from "../config/prisma";
import { Errors } from "../utils/errors";
import { countWords, tokenizeSentence } from "../utils/words";
import { assertOwnership } from "../utils/ownership";
import { resolveTopicByIdOrSlug } from "../utils/topicLookup";

export interface CreateSentenceInput {
  topicId: string;
  text: string;
  difficulty: Difficulty;
  notes?: string;
}

export interface UpdateSentenceInput {
  topicId?: string;
  text?: string;
  difficulty?: Difficulty;
  notes?: string | null;
}

function formatSentenceDto(
  record: {
    id: string;
    topicId: string;
    text: string;
    difficulty: Difficulty;
    wordCount: number;
    createdAt: Date;
    topic?: { id: string; slug: string; name: string };
    notes?: string | null;
  },
  isCustom: boolean
) {
  return {
    id: record.id,
    topicId: record.topicId,
    ...(record.topic ? { topic: record.topic } : {}),
    text: record.text,
    difficulty: record.difficulty,
    wordCount: record.wordCount,
    words: tokenizeSentence(record.text),
    isCustom,
    notes: record.notes ?? null,
    createdAt: record.createdAt,
  };
}

export async function getSentenceById(id: string, userId?: string) {
  const librarySentence = await prisma.sentence.findUnique({
    where: { id },
    include: { topic: { select: { id: true, slug: true, name: true } } },
  });

  if (librarySentence) {
    if (librarySentence.isCustom && librarySentence.createdById) {
      assertOwnership(librarySentence.createdById, userId, "custom sentence");
    }
    return formatSentenceDto(librarySentence, librarySentence.isCustom);
  }

  const userSentence = await prisma.userSentence.findUnique({
    where: { id },
    include: { topic: { select: { id: true, slug: true, name: true } } },
  });

  if (!userSentence) {
    throw Errors.notFound("Sentence not found");
  }

  assertOwnership(userSentence.userId, userId, "custom sentence");
  return formatSentenceDto(userSentence, true);
}

export async function createCustomSentence(
  userId: string,
  input: CreateSentenceInput
) {
  const topic = await resolveTopicByIdOrSlug(input.topicId);

  const normalizedText = input.text.trim().replace(/\s+/g, " ");
  const wordCount = countWords(normalizedText);

  if (wordCount < 2) {
    throw Errors.badRequest("Please enter a sentence with at least 2 words");
  }

  const created = await prisma.userSentence.create({
    data: {
      userId,
      topicId: topic.id,
      text: normalizedText,
      difficulty: input.difficulty,
      wordCount,
      notes: input.notes,
    },
    include: {
      topic: { select: { id: true, slug: true, name: true } },
    },
  });

  return formatSentenceDto(created, true);
}

export async function updateCustomSentence(
  userId: string,
  sentenceId: string,
  input: UpdateSentenceInput
) {
  const existing = await prisma.userSentence.findUnique({
    where: { id: sentenceId },
  });

  if (!existing) {
    throw Errors.notFound("Custom sentence not found");
  }

  assertOwnership(existing.userId, userId, "custom sentence");

  const resolvedTopicId = input.topicId
    ? (await resolveTopicByIdOrSlug(input.topicId)).id
    : existing.topicId;

  let text = existing.text;
  let wordCount = existing.wordCount;
  if (input.text !== undefined) {
    text = input.text.trim().replace(/\s+/g, " ");
    wordCount = countWords(text);
    if (wordCount < 2) {
      throw Errors.badRequest("Sentence must contain at least 2 words");
    }
  }

  const updated = await prisma.userSentence.update({
    where: { id: sentenceId },
    data: {
      topicId: resolvedTopicId,
      text,
      wordCount,
      difficulty: input.difficulty ?? existing.difficulty,
      notes: input.notes !== undefined ? input.notes : existing.notes,
    },
    include: {
      topic: { select: { id: true, slug: true, name: true } },
    },
  });

  return formatSentenceDto(updated, true);
}

export async function deleteCustomSentence(userId: string, sentenceId: string) {
  const existing = await prisma.userSentence.findUnique({
    where: { id: sentenceId },
  });

  if (!existing) {
    throw Errors.notFound("Custom sentence not found");
  }

  assertOwnership(existing.userId, userId, "custom sentence");

  await prisma.userSentence.delete({ where: { id: sentenceId } });
  return { deleted: true, id: sentenceId };
}
