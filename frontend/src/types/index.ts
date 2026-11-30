export type Difficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export type SessionStatus = "IN_PROGRESS" | "COMPLETED" | "ABANDONED";

export type ThemePreference = "SYSTEM" | "LIGHT" | "DARK";

export interface UserSettings {
  id: string;
  userId: string;
  defaultDifficulty: Difficulty;
  preferredInitialDurationMs: number;
  speedReductionMs: number;
  minDurationMs: number;
  maxRounds: number;
  theme: ThemePreference;
}

export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  settings?: UserSettings | null;
}

export interface Topic {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
  sentenceCount: number;
  customSentenceCount?: number;
  difficultyCounts?: {
    BEGINNER: number;
    INTERMEDIATE: number;
    ADVANCED: number;
  };
}

export interface Sentence {
  id: string;
  topicId: string;
  topic?: {
    id: string;
    slug: string;
    name: string;
  };
  text: string;
  difficulty: Difficulty;
  wordCount: number;
  words: string[];
  isCustom: boolean;
  notes?: string | null;
  createdAt: string;
}

export interface PracticeRoundRecord {
  id?: string;
  roundNumber: number;
  wordDurationMs: number;
  wordsDisplayed: number;
  completed: boolean;
  durationMs: number;
}

export interface PracticeSession {
  id: string;
  userId?: string;
  topicId?: string | null;
  topic?: {
    id: string;
    slug: string;
    name: string;
    icon?: string;
  } | null;
  sentenceId?: string | null;
  userSentenceId?: string | null;
  sentenceText: string;
  wordCount: number;
  initialDurationMs: number;
  reductionMs: number;
  minDurationMs: number;
  maxRounds: number;
  difficulty: Difficulty;
  completedRounds: number;
  totalWordsDisplayed: number;
  fastestIntervalMs: number | null;
  totalDurationMs: number;
  status: SessionStatus;
  startedAt: string;
  completedAt?: string | null;
  rounds?: PracticeRoundRecord[];
}

export interface StatisticsOverview {
  totalSessions: number;
  totalCompletedRounds: number;
  totalWordsSpoken: number;
  totalPracticeDurationMs: number;
  bestAchievedSpeedMs: number | null;
  dailyStats: {
    sessionsToday: number;
    roundsToday: number;
    wordsToday: number;
    durationTodayMs: number;
    dailyGoalMinutes?: number;
    dailyGoalProgressPct?: number;
    currentStreakDays?: number;
    longestStreakDays?: number;
  };
  recentSessions: PracticeSession[];
  recommendedTopics: Array<{
    id: string;
    slug: string;
    name: string;
    description: string;
    icon: string;
    sentenceCount: number;
    sessionsCompleted: number;
    masteredCount?: number;
  }>;
}

export interface DailySprintItem {
  id: string;
  topicId: string;
  topic: {
    id: string;
    slug: string;
    name: string;
    icon: string;
  };
  text: string;
  difficulty: Difficulty;
  wordCount: number;
  words: string[];
}

export interface DailySprint {
  date: string;
  title: string;
  items: DailySprintItem[];
}

export interface StatisticsProgress {
  speedProgression: Array<{
    sessionId: string;
    date: string;
    topicName: string;
    difficulty: Difficulty;
    initialDurationMs: number;
    fastestIntervalMs: number;
    completedRounds: number;
  }>;
  topicProgress: Array<{
    topicId: string;
    slug: string;
    name: string;
    icon: string;
    totalSentences?: number;
    masteredCount?: number;
    sessionsCount: number;
    totalRounds: number;
    bestSpeedMs: number | null;
    lastPracticedAt: string | null;
  }>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
