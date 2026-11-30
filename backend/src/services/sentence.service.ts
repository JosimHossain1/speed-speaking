import { Difficulty } from "@prisma/client";
import { prisma } from "../config/prisma";
import { Errors } from "../utils/errors";
import { countWords, tokenizeSentence } from "../utils/words";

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

export async function getSentenceById(id: string, userId?: string) {
  const librarySentence = await prisma.sentence.findUnique({
    where: { id },
    include: { topic: { select: { id: true, slug: true, name: true } } },
  });

  if (librarySentence) {
    if (
      librarySentence.isCustom &&
      librarySentence.createdById &&
      librarySentence.createdById !== userId
    ) {
      throw Errors.forbidden("You do not have access to this custom sentence");
    }

    return {
      id: librarySentence.id,
      topicId: librarySentence.topicId,
      topic: librarySentence.topic,
      text: librarySentence.text,
      difficulty: librarySentence.difficulty,
      wordCount: librarySentence.wordCount,
      words: tokenizeSentence(librarySentence.text),
      isCustom: librarySentence.isCustom,
      notes: null,
      createdAt: librarySentence.createdAt,
    };
  }

  const userSentence = await prisma.userSentence.findUnique({
    where: { id },
    include: { topic: { select: { id: true, slug: true, name: true } } },
  });

  if (!userSentence) {
    throw Errors.notFound("Sentence not found");
  }

  if (userSentence.userId !== userId) {
    throw Errors.forbidden("You do not have access to this custom sentence");
  }

  return {
    id: userSentence.id,
    topicId: userSentence.topicId,
    topic: userSentence.topic,
    text: userSentence.text,
    difficulty: userSentence.difficulty,
    wordCount: userSentence.wordCount,
    words: tokenizeSentence(userSentence.text),
    isCustom: true,
    notes: userSentence.notes,
    createdAt: userSentence.createdAt,
  };
}

export async function createCustomSentence(
  userId: string,
  input: CreateSentenceInput
) {
  const topic = await prisma.topic.findFirst({
    where: { OR: [{ id: input.topicId }, { slug: input.topicId }] },
  });

  if (!topic) {
    throw Errors.notFound("Selected topic does not exist");
  }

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

  return {
    id: created.id,
    topicId: created.topicId,
    topic: created.topic,
    text: created.text,
    difficulty: created.difficulty,
    wordCount: created.wordCount,
    words: tokenizeSentence(created.text),
    isCustom: true,
    notes: created.notes,
    createdAt: created.createdAt,
  };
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

  if (existing.userId !== userId) {
    throw Errors.forbidden("You can only edit your own custom sentences");
  }

  let resolvedTopicId = existing.topicId;
  if (input.topicId) {
    const topic = await prisma.topic.findFirst({
      where: { OR: [{ id: input.topicId }, { slug: input.topicId }] },
    });
    if (!topic) {
      throw Errors.notFound("Selected topic does not exist");
    }
    resolvedTopicId = topic.id;
  }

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

  return {
    id: updated.id,
    topicId: updated.topicId,
    topic: updated.topic,
    text: updated.text,
    difficulty: updated.difficulty,
    wordCount: updated.wordCount,
    words: tokenizeSentence(updated.text),
    isCustom: true,
    notes: updated.notes,
    createdAt: updated.createdAt,
  };
}

export async function deleteCustomSentence(userId: string, sentenceId: string) {
  const existing = await prisma.userSentence.findUnique({
    where: { id: sentenceId },
  });

  if (!existing) {
    throw Errors.notFound("Custom sentence not found");
  }

  if (existing.userId !== userId) {
    throw Errors.forbidden("You can only delete your own custom sentences");
  }

  await prisma.userSentence.delete({ where: { id: sentenceId } });
  return { deleted: true, id: sentenceId };
}
