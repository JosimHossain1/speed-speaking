import { Difficulty, Prisma, SessionStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { buildPaginationMeta, getPaginationOffset } from "../utils/pagination";

export async function getStatisticsOverview(userId: string) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [allFinishedSessions, todaySessions, recentSessions, topics] =
    await Promise.all([
      prisma.practiceSession.findMany({
        where: {
          userId,
          status: { in: [SessionStatus.COMPLETED, SessionStatus.ABANDONED] },
          completedRounds: { gt: 0 },
        },
        select: {
          id: true,
          topicId: true,
          completedRounds: true,
          totalWordsDisplayed: true,
          fastestIntervalMs: true,
          totalDurationMs: true,
          startedAt: true,
        },
      }),
      prisma.practiceSession.findMany({
        where: {
          userId,
          startedAt: { gte: startOfToday },
          completedRounds: { gt: 0 },
        },
        select: {
          completedRounds: true,
          totalWordsDisplayed: true,
          totalDurationMs: true,
        },
      }),
      prisma.practiceSession.findMany({
        where: { userId },
        orderBy: { startedAt: "desc" },
        take: 6,
        include: {
          topic: { select: { id: true, slug: true, name: true, icon: true } },
        },
      }),
      prisma.topic.findMany({
        orderBy: { sortOrder: "asc" },
        include: {
          _count: { select: { sentences: true } },
        },
      }),
    ]);

  const totalSessions = allFinishedSessions.length;
  const totalCompletedRounds = allFinishedSessions.reduce(
    (acc, s) => acc + s.completedRounds,
    0
  );
  const totalWordsSpoken = allFinishedSessions.reduce(
    (acc, s) => acc + s.totalWordsDisplayed,
    0
  );
  const totalPracticeDurationMs = allFinishedSessions.reduce(
    (acc, s) => acc + s.totalDurationMs,
    0
  );

  const validFastest = allFinishedSessions
    .map((s) => s.fastestIntervalMs)
    .filter((v): v is number => v !== null && v > 0);
  const bestAchievedSpeedMs =
    validFastest.length > 0 ? Math.min(...validFastest) : null;

  const dailyStats = {
    sessionsToday: todaySessions.length,
    roundsToday: todaySessions.reduce((acc, s) => acc + s.completedRounds, 0),
    wordsToday: todaySessions.reduce((acc, s) => acc + s.totalWordsDisplayed, 0),
    durationTodayMs: todaySessions.reduce((acc, s) => acc + s.totalDurationMs, 0),
  };

  // Recommend topics the user has practiced least
  const topicPracticeCounts = new Map<string, number>();
  for (const s of allFinishedSessions) {
    if (s.topicId) {
      topicPracticeCounts.set(
        s.topicId,
        (topicPracticeCounts.get(s.topicId) ?? 0) + 1
      );
    }
  }

  const recommendedTopics = [...topics]
    .sort((a, b) => {
      const countA = topicPracticeCounts.get(a.id) ?? 0;
      const countB = topicPracticeCounts.get(b.id) ?? 0;
      if (countA !== countB) return countA - countB;
      return a.sortOrder - b.sortOrder;
    })
    .slice(0, 4)
    .map((t) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      description: t.description,
      icon: t.icon,
      sentenceCount: t._count.sentences,
      sessionsCompleted: topicPracticeCounts.get(t.id) ?? 0,
    }));

  return {
    totalSessions,
    totalCompletedRounds,
    totalWordsSpoken,
    totalPracticeDurationMs,
    bestAchievedSpeedMs,
    dailyStats,
    recentSessions,
    recommendedTopics,
  };
}

export async function getStatisticsProgress(userId: string) {
  const [sessions, topics] = await Promise.all([
    prisma.practiceSession.findMany({
      where: {
        userId,
        completedRounds: { gt: 0 },
      },
      orderBy: { startedAt: "asc" },
      include: {
        topic: { select: { id: true, slug: true, name: true, icon: true } },
      },
    }),
    prisma.topic.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, slug: true, name: true, icon: true },
    }),
  ]);

  // Speed progression series (last 20 meaningful sessions)
  const speedProgression = sessions.slice(-20).map((s) => ({
    sessionId: s.id,
    date: s.startedAt,
    topicName: s.topic?.name ?? "Custom",
    difficulty: s.difficulty,
    initialDurationMs: s.initialDurationMs,
    fastestIntervalMs: s.fastestIntervalMs ?? s.initialDurationMs,
    completedRounds: s.completedRounds,
  }));

  // Topic-wise aggregation
  const topicMap = new Map<
    string,
    {
      topicId: string;
      slug: string;
      name: string;
      icon: string;
      sessionsCount: number;
      totalRounds: number;
      bestSpeedMs: number | null;
      lastPracticedAt: Date | null;
    }
  >();

  for (const t of topics) {
    topicMap.set(t.id, {
      topicId: t.id,
      slug: t.slug,
      name: t.name,
      icon: t.icon,
      sessionsCount: 0,
      totalRounds: 0,
      bestSpeedMs: null,
      lastPracticedAt: null,
    });
  }

  for (const s of sessions) {
    if (!s.topicId || !topicMap.has(s.topicId)) continue;
    const entry = topicMap.get(s.topicId)!;
    entry.sessionsCount += 1;
    entry.totalRounds += s.completedRounds;
    if (s.fastestIntervalMs !== null) {
      entry.bestSpeedMs =
        entry.bestSpeedMs === null
          ? s.fastestIntervalMs
          : Math.min(entry.bestSpeedMs, s.fastestIntervalMs);
    }
    entry.lastPracticedAt = s.startedAt;
  }

  const topicProgress = Array.from(topicMap.values()).sort(
    (a, b) => b.sessionsCount - a.sessionsCount
  );

  return {
    speedProgression,
    topicProgress,
  };
}

export async function getStatisticsHistory(
  userId: string,
  query: {
    page: number;
    limit: number;
    topicId?: string;
    difficulty?: Difficulty;
  }
) {
  const where: Prisma.PracticeSessionWhereInput = {
    userId,
    ...(query.topicId ? { topicId: query.topicId } : {}),
    ...(query.difficulty ? { difficulty: query.difficulty } : {}),
  };

  const skip = getPaginationOffset(query.page, query.limit);

  const [items, total] = await Promise.all([
    prisma.practiceSession.findMany({
      where,
      orderBy: { startedAt: "desc" },
      skip,
      take: query.limit,
      include: {
        topic: { select: { id: true, slug: true, name: true, icon: true } },
        rounds: { orderBy: { roundNumber: "asc" } },
      },
    }),
    prisma.practiceSession.count({ where }),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(query.page, query.limit, total),
  };
}
