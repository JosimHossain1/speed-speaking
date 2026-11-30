import { Difficulty, Prisma, SessionStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { Errors } from "../utils/errors";
import { countWords } from "../utils/words";
import { assertOwnership } from "../utils/ownership";
import { buildPaginationMeta, getPaginationOffset } from "../utils/pagination";
import { resolveOptionalTopicId } from "../utils/topicLookup";

export interface RoundInput {
  roundNumber: number;
  wordDurationMs: number;
  wordsDisplayed: number;
  completed: boolean;
  durationMs: number;
}

export interface CreateSessionInput {
  topicId?: string | null;
  sentenceId?: string | null;
  userSentenceId?: string | null;
  sentenceText: string;
  initialDurationMs: number;
  reductionMs: number;
  minDurationMs: number;
  maxRounds: number;
  difficulty: Difficulty;
}

export interface ListSessionsQuery {
  page: number;
  limit: number;
  topicId?: string;
  difficulty?: Difficulty;
  status?: SessionStatus;
}

export interface UpdateSessionInput {
  completedRounds?: number;
  totalWordsDisplayed?: number;
  fastestIntervalMs?: number | null;
  totalDurationMs?: number;
  status?: SessionStatus;
  rounds?: RoundInput[];
}

export interface CompleteSessionInput {
  completedRounds: number;
  totalWordsDisplayed: number;
  fastestIntervalMs?: number | null;
  totalDurationMs: number;
  status: "COMPLETED" | "ABANDONED";
  rounds: RoundInput[];
}

const SESSION_INCLUDE = {
  topic: { select: { id: true, slug: true, name: true, icon: true } },
  rounds: { orderBy: { roundNumber: "asc" as const } },
};

async function findOwnedSession(userId: string, sessionId: string) {
  const existing = await prisma.practiceSession.findUnique({
    where: { id: sessionId },
    include: SESSION_INCLUDE,
  });

  if (!existing) {
    throw Errors.notFound("Practice session not found");
  }

  assertOwnership(existing.userId, userId, "practice session");
  return existing;
}

export async function createPracticeSession(
  userId: string,
  input: CreateSessionInput
) {
  const resolvedTopicId = await resolveOptionalTopicId(input.topicId);

  let resolvedSentenceId: string | null = null;
  if (input.sentenceId) {
    const exists = await prisma.sentence.findUnique({
      where: { id: input.sentenceId },
      select: { id: true },
    });
    if (exists) resolvedSentenceId = exists.id;
  }

  let resolvedUserSentenceId: string | null = null;
  if (input.userSentenceId) {
    const exists = await prisma.userSentence.findFirst({
      where: { id: input.userSentenceId, userId },
      select: { id: true },
    });
    if (exists) resolvedUserSentenceId = exists.id;
  }

  const normalizedSentence = input.sentenceText.trim().replace(/\s+/g, " ");
  const wordCount = countWords(normalizedSentence);

  return prisma.practiceSession.create({
    data: {
      userId,
      topicId: resolvedTopicId,
      sentenceId: resolvedSentenceId,
      userSentenceId: resolvedUserSentenceId,
      sentenceText: normalizedSentence,
      wordCount,
      initialDurationMs: input.initialDurationMs,
      reductionMs: input.reductionMs,
      minDurationMs: input.minDurationMs,
      maxRounds: input.maxRounds,
      difficulty: input.difficulty,
      status: SessionStatus.IN_PROGRESS,
    },
    include: SESSION_INCLUDE,
  });
}

export async function listPracticeSessions(
  userId: string,
  query: ListSessionsQuery
) {
  const where: Prisma.PracticeSessionWhereInput = {
    userId,
    ...(query.topicId ? { topicId: query.topicId } : {}),
    ...(query.difficulty ? { difficulty: query.difficulty } : {}),
    ...(query.status ? { status: query.status } : {}),
  };

  const skip = getPaginationOffset(query.page, query.limit);

  const [sessions, total] = await Promise.all([
    prisma.practiceSession.findMany({
      where,
      orderBy: { startedAt: "desc" },
      skip,
      take: query.limit,
      include: SESSION_INCLUDE,
    }),
    prisma.practiceSession.count({ where }),
  ]);

  return {
    sessions,
    pagination: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function getPracticeSessionById(
  userId: string,
  sessionId: string
) {
  return findOwnedSession(userId, sessionId);
}

async function upsertRounds(sessionId: string, rounds: RoundInput[]) {
  for (const round of rounds) {
    await prisma.practiceRound.upsert({
      where: {
        sessionId_roundNumber: {
          sessionId,
          roundNumber: round.roundNumber,
        },
      },
      update: {
        wordDurationMs: round.wordDurationMs,
        wordsDisplayed: round.wordsDisplayed,
        completed: round.completed,
        durationMs: round.durationMs,
        completedAt: round.completed ? new Date() : null,
      },
      create: {
        sessionId,
        roundNumber: round.roundNumber,
        wordDurationMs: round.wordDurationMs,
        wordsDisplayed: round.wordsDisplayed,
        completed: round.completed,
        durationMs: round.durationMs,
        completedAt: round.completed ? new Date() : null,
      },
    });
  }
}

export async function updatePracticeSession(
  userId: string,
  sessionId: string,
  input: UpdateSessionInput
) {
  await findOwnedSession(userId, sessionId);

  if (input.rounds && input.rounds.length > 0) {
    await upsertRounds(sessionId, input.rounds);
  }

  return prisma.practiceSession.update({
    where: { id: sessionId },
    data: {
      ...(input.completedRounds !== undefined
        ? { completedRounds: input.completedRounds }
        : {}),
      ...(input.totalWordsDisplayed !== undefined
        ? { totalWordsDisplayed: input.totalWordsDisplayed }
        : {}),
      ...(input.fastestIntervalMs !== undefined
        ? { fastestIntervalMs: input.fastestIntervalMs }
        : {}),
      ...(input.totalDurationMs !== undefined
        ? { totalDurationMs: input.totalDurationMs }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
    include: SESSION_INCLUDE,
  });
}

export async function completePracticeSession(
  userId: string,
  sessionId: string,
  input: CompleteSessionInput
) {
  await findOwnedSession(userId, sessionId);

  if (input.rounds.length > 0) {
    await upsertRounds(sessionId, input.rounds);
  }

  const completedRoundsFromInput = input.rounds.filter((r) => r.completed);
  let derivedFastest = input.fastestIntervalMs ?? null;
  if (derivedFastest === null && completedRoundsFromInput.length > 0) {
    derivedFastest = Math.min(
      ...completedRoundsFromInput.map((r) => r.wordDurationMs)
    );
  }

  return prisma.practiceSession.update({
    where: { id: sessionId },
    data: {
      completedRounds: input.completedRounds,
      totalWordsDisplayed: input.totalWordsDisplayed,
      fastestIntervalMs: derivedFastest,
      totalDurationMs: input.totalDurationMs,
      status: input.status,
      completedAt: new Date(),
    },
    include: SESSION_INCLUDE,
  });
}
