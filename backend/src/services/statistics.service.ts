import { Difficulty, Prisma, SessionStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { buildPaginationMeta, getPaginationOffset } from "../utils/pagination";
import { tokenizeSentence } from "../utils/words";

function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function computeStreaks(dates: Date[]): {
  currentStreakDays: number;
  longestStreakDays: number;
} {
  if (dates.length === 0) {
    return { currentStreakDays: 0, longestStreakDays: 0 };
  }

  const uniqueDays = Array.from(new Set(dates.map(toLocalDayKey))).sort();
  let longest = 1;
  let running = 1;

  for (let i = 1; i < uniqueDays.length; i += 1) {
    const prev = new Date(`${uniqueDays[i - 1]}T00:00:00`);
    const curr = new Date(`${uniqueDays[i]}T00:00:00`);
    const diffDays = Math.round(
      (curr.getTime() - prev.getTime()) / (24 * 60 * 60 * 1000)
    );
    if (diffDays === 1) {
      running += 1;
      longest = Math.max(longest, running);
    } else {
      running = 1;
    }
  }

  const today = new Date();
  const todayKey = toLocalDayKey(today);
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayKey = toLocalDayKey(yesterday);

  const daySet = new Set(uniqueDays);
  let currentStreak = 0;
  let cursor = daySet.has(todayKey)
    ? today
    : daySet.has(yesterdayKey)
      ? yesterday
      : null;

  while (cursor && daySet.has(toLocalDayKey(cursor))) {
    currentStreak += 1;
    cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);
  }

  return {
    currentStreakDays: currentStreak,
    longestStreakDays: longest,
  };
}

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
          sentenceText: true,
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

  const { currentStreakDays, longestStreakDays } = computeStreaks(
    allFinishedSessions.map((s) => s.startedAt)
  );

  const dailyGoalMinutes = 5;
  const durationTodayMs = todaySessions.reduce(
    (acc, s) => acc + s.totalDurationMs,
    0
  );

  const dailyStats = {
    sessionsToday: todaySessions.length,
    roundsToday: todaySessions.reduce((acc, s) => acc + s.completedRounds, 0),
    wordsToday: todaySessions.reduce((acc, s) => acc + s.totalWordsDisplayed, 0),
    durationTodayMs,
    dailyGoalMinutes,
    dailyGoalProgressPct: Math.min(
      100,
      Math.round((durationTodayMs / (dailyGoalMinutes * 60 * 1000)) * 100)
    ),
    currentStreakDays,
    longestStreakDays,
  };

  // Track topic session counts & mastered sentences (fastestIntervalMs <= 400ms)
  const topicPracticeCounts = new Map<string, number>();
  const topicMasteredSet = new Map<string, Set<string>>();

  for (const s of allFinishedSessions) {
    if (!s.topicId) continue;
    topicPracticeCounts.set(
      s.topicId,
      (topicPracticeCounts.get(s.topicId) ?? 0) + 1
    );
    if (s.fastestIntervalMs !== null && s.fastestIntervalMs <= 400) {
      const set = topicMasteredSet.get(s.topicId) ?? new Set<string>();
      set.add(s.sentenceText);
      topicMasteredSet.set(s.topicId, set);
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
      masteredCount: topicMasteredSet.get(t.id)?.size ?? 0,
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
      include: { _count: { select: { sentences: true } } },
    }),
  ]);

  const speedProgression = sessions.slice(-20).map((s) => ({
    sessionId: s.id,
    date: s.startedAt,
    topicName: s.topic?.name ?? "Custom",
    difficulty: s.difficulty,
    initialDurationMs: s.initialDurationMs,
    fastestIntervalMs: s.fastestIntervalMs ?? s.initialDurationMs,
    completedRounds: s.completedRounds,
  }));

  const topicMap = new Map<
    string,
    {
      topicId: string;
      slug: string;
      name: string;
      icon: string;
      totalSentences: number;
      masteredSentences: Set<string>;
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
      totalSentences: t._count.sentences,
      masteredSentences: new Set(),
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
      if (s.fastestIntervalMs <= 400) {
        entry.masteredSentences.add(s.sentenceText);
      }
    }
    entry.lastPracticedAt = s.startedAt;
  }

  const topicProgress = Array.from(topicMap.values())
    .map(({ masteredSentences, ...rest }) => ({
      ...rest,
      masteredCount: masteredSentences.size,
    }))
    .sort((a, b) => b.sessionsCount - a.sessionsCount);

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

/**
 * Generates a balanced 3-sentence Daily Fluency Sprint (Beginner -> Intermediate -> Advanced)
 * available for both guests and signed-in users.
 */
export async function getDailyFluencySprint() {
  const daySeed = Math.floor(Date.now() / (24 * 60 * 60 * 1000));

  const pickByDifficulty = async (difficulty: Difficulty, offset: number) => {
    const pool = await prisma.sentence.findMany({
      where: { isCustom: false, difficulty },
      orderBy: { id: "asc" },
      include: {
        topic: { select: { id: true, slug: true, name: true, icon: true } },
      },
    });
    if (pool.length === 0) return null;
    const chosen = pool[(daySeed + offset) % pool.length];
    return {
      id: chosen.id,
      topicId: chosen.topicId,
      topic: chosen.topic,
      text: chosen.text,
      difficulty: chosen.difficulty,
      wordCount: chosen.wordCount,
      words: tokenizeSentence(chosen.text),
    };
  };

  const [beginner, intermediate, advanced] = await Promise.all([
    pickByDifficulty(Difficulty.BEGINNER, 0),
    pickByDifficulty(Difficulty.INTERMEDIATE, 3),
    pickByDifficulty(Difficulty.ADVANCED, 7),
  ]);

  return {
    date: toLocalDayKey(new Date()),
    title: "3-Minute Daily Fluency Sprint",
    items: [beginner, intermediate, advanced].filter(Boolean),
  };
}

/**
 * Looks up the authenticated user's personal best achieved speed (ms)
 * for a given sentence text, enabling the HUD Personal Best Ghost Marker.
 */
export async function getSentencePersonalBest(
  userId: string,
  sentenceText: string
) {
  const normalized = sentenceText.trim().replace(/\s+/g, " ");
  const best = await prisma.practiceSession.findFirst({
    where: {
      userId,
      sentenceText: normalized,
      fastestIntervalMs: { not: null },
    },
    orderBy: { fastestIntervalMs: "asc" },
    select: {
      fastestIntervalMs: true,
      completedRounds: true,
      startedAt: true,
    },
  });

  return best
    ? {
        bestSpeedMs: best.fastestIntervalMs,
        completedRounds: best.completedRounds,
        achievedAt: best.startedAt,
      }
    : { bestSpeedMs: null, completedRounds: 0, achievedAt: null };
}
