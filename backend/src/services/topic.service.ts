import { Difficulty, Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { Errors } from "../utils/errors";
import { tokenizeSentence } from "../utils/words";

export interface ListTopicsQuery {
  search?: string;
  difficulty?: Difficulty;
}

export interface ListTopicSentencesQuery {
  difficulty?: Difficulty;
  length?: "short" | "medium" | "long";
  minWords?: number;
  maxWords?: number;
  random?: boolean;
}

function getWordLengthBounds(query: ListTopicSentencesQuery): {
  gte?: number;
  lte?: number;
} {
  let gte = query.minWords;
  let lte = query.maxWords;

  if (query.length === "short") {
    gte = gte ?? 1;
    lte = lte ?? 10;
  } else if (query.length === "medium") {
    gte = gte ?? 11;
    lte = lte ?? 16;
  } else if (query.length === "long") {
    gte = gte ?? 17;
  }

  const filter: { gte?: number; lte?: number } = {};
  if (gte !== undefined) filter.gte = gte;
  if (lte !== undefined) filter.lte = lte;
  return filter;
}

export async function listTopics(query: ListTopicsQuery, userId?: string) {
  const where: Prisma.TopicWhereInput = {};

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { description: { contains: query.search, mode: "insensitive" } },
    ];
  }

  if (query.difficulty) {
    where.sentences = {
      some: {
        difficulty: query.difficulty,
        isCustom: false,
      },
    };
  }

  const topics = await prisma.topic.findMany({
    where,
    orderBy: { sortOrder: "asc" },
    include: {
      sentences: {
        where: { isCustom: false },
        select: { id: true, difficulty: true, wordCount: true },
      },
      ...(userId
        ? {
            userSentences: {
              where: { userId },
              select: { id: true, difficulty: true, wordCount: true },
            },
          }
        : {}),
    },
  });

  return topics.map((topic) => {
    const customList =
      "userSentences" in topic && Array.isArray(topic.userSentences)
        ? topic.userSentences
        : [];
    const all = [...topic.sentences, ...customList];

    const difficultyCounts = {
      BEGINNER: all.filter((s) => s.difficulty === Difficulty.BEGINNER).length,
      INTERMEDIATE: all.filter((s) => s.difficulty === Difficulty.INTERMEDIATE)
        .length,
      ADVANCED: all.filter((s) => s.difficulty === Difficulty.ADVANCED).length,
    };

    return {
      id: topic.id,
      slug: topic.slug,
      name: topic.name,
      description: topic.description,
      icon: topic.icon,
      sortOrder: topic.sortOrder,
      sentenceCount: all.length,
      customSentenceCount: customList.length,
      difficultyCounts,
    };
  });
}

export async function findTopicByIdOrSlug(idOrSlug: string) {
  const topic = await prisma.topic.findFirst({
    where: {
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    include: {
      _count: {
        select: { sentences: true },
      },
    },
  });

  if (!topic) {
    throw Errors.notFound("Topic not found");
  }

  return {
    id: topic.id,
    slug: topic.slug,
    name: topic.name,
    description: topic.description,
    icon: topic.icon,
    sortOrder: topic.sortOrder,
    sentenceCount: topic._count.sentences,
  };
}

export async function listSentencesForTopic(
  idOrSlug: string,
  query: ListTopicSentencesQuery,
  userId?: string
) {
  const topic = await findTopicByIdOrSlug(idOrSlug);
  const wordBounds = getWordLengthBounds(query);

  const libraryWhere: Prisma.SentenceWhereInput = {
    topicId: topic.id,
    isCustom: false,
    ...(query.difficulty ? { difficulty: query.difficulty } : {}),
    ...(Object.keys(wordBounds).length > 0 ? { wordCount: wordBounds } : {}),
  };

  const librarySentences = await prisma.sentence.findMany({
    where: libraryWhere,
    orderBy: [{ difficulty: "asc" }, { wordCount: "asc" }],
  });

  const userSentences = userId
    ? await prisma.userSentence.findMany({
        where: {
          userId,
          topicId: topic.id,
          ...(query.difficulty ? { difficulty: query.difficulty } : {}),
          ...(Object.keys(wordBounds).length > 0
            ? { wordCount: wordBounds }
            : {}),
        },
        orderBy: { createdAt: "desc" },
      })
    : [];

  const combined = [
    ...userSentences.map((s) => ({
      id: s.id,
      topicId: s.topicId,
      text: s.text,
      difficulty: s.difficulty,
      wordCount: s.wordCount,
      words: tokenizeSentence(s.text),
      isCustom: true,
      notes: s.notes,
      createdAt: s.createdAt,
    })),
    ...librarySentences.map((s) => ({
      id: s.id,
      topicId: s.topicId,
      text: s.text,
      difficulty: s.difficulty,
      wordCount: s.wordCount,
      words: tokenizeSentence(s.text),
      isCustom: false,
      notes: null,
      createdAt: s.createdAt,
    })),
  ];

  if (query.random) {
    if (combined.length === 0) {
      return { topic, sentences: [], selected: null };
    }
    const randomIndex = Math.floor(Math.random() * combined.length);
    return {
      topic,
      sentences: [combined[randomIndex]],
      selected: combined[randomIndex],
    };
  }

  return { topic, sentences: combined };
}
