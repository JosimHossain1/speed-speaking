import { apiRequest } from "./client";
import type {
  DailySprint,
  Difficulty,
  PaginationMeta,
  PracticeRoundRecord,
  PracticeSession,
  Sentence,
  StatisticsOverview,
  StatisticsProgress,
  ThemePreference,
  Topic,
  User,
  UserSettings,
} from "@/types";

export const authApi = {
  async register(input: { name: string; email: string; password: string }) {
    const res = await apiRequest<{ user: User }>("/auth/register", {
      method: "POST",
      body: input,
    });
    return res.data;
  },

  async login(input: { email: string; password: string }) {
    const res = await apiRequest<{ user: User }>("/auth/login", {
      method: "POST",
      body: input,
    });
    return res.data;
  },

  async logout() {
    await apiRequest<{ message: string }>("/auth/logout", { method: "POST" });
  },

  async me() {
    const res = await apiRequest<{ user: User }>("/auth/me");
    return res.data.user;
  },

  async updateProfile(input: {
    name?: string;
    email?: string;
    currentPassword?: string;
    newPassword?: string;
  }) {
    const res = await apiRequest<{ user: User }>("/auth/profile", {
      method: "PUT",
      body: input,
    });
    return res.data.user;
  },

  async forgotPassword(email: string) {
    const res = await apiRequest<{ message: string; devResetToken?: string }>(
      "/auth/forgot-password",
      { method: "POST", body: { email } }
    );
    return res.data;
  },

  async resetPassword(token: string, newPassword: string) {
    const res = await apiRequest<{ message: string }>("/auth/reset-password", {
      method: "POST",
      body: { token, newPassword },
    });
    return res.data;
  },
};

export const topicsApi = {
  async list(params?: { search?: string; difficulty?: Difficulty }) {
    const res = await apiRequest<Topic[]>("/topics", { params });
    return res.data;
  },

  async getById(idOrSlug: string) {
    const res = await apiRequest<Topic>(`/topics/${encodeURIComponent(idOrSlug)}`);
    return res.data;
  },

  async getSentences(
    idOrSlug: string,
    params?: {
      difficulty?: Difficulty;
      length?: "short" | "medium" | "long";
      minWords?: number;
      maxWords?: number;
      random?: boolean;
    }
  ) {
    const res = await apiRequest<{
      topic: Topic;
      sentences: Sentence[];
      selected?: Sentence | null;
    }>(`/topics/${encodeURIComponent(idOrSlug)}/sentences`, { params });
    return res.data;
  },
};

export const sentencesApi = {
  async getById(id: string) {
    const res = await apiRequest<Sentence>(`/sentences/${encodeURIComponent(id)}`);
    return res.data;
  },

  async create(input: {
    topicId: string;
    text: string;
    difficulty: Difficulty;
    notes?: string;
  }) {
    const res = await apiRequest<Sentence>("/sentences", {
      method: "POST",
      body: input,
    });
    return res.data;
  },

  async update(
    id: string,
    input: {
      topicId?: string;
      text?: string;
      difficulty?: Difficulty;
      notes?: string | null;
    }
  ) {
    const res = await apiRequest<Sentence>(
      `/sentences/${encodeURIComponent(id)}`,
      { method: "PUT", body: input }
    );
    return res.data;
  },

  async remove(id: string) {
    const res = await apiRequest<{ deleted: boolean; id: string }>(
      `/sentences/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    return res.data;
  },
};

export const practiceApi = {
  async createSession(input: {
    topicId?: string | null;
    sentenceId?: string | null;
    userSentenceId?: string | null;
    sentenceText: string;
    initialDurationMs: number;
    reductionMs: number;
    minDurationMs: number;
    maxRounds: number;
    difficulty: Difficulty;
  }) {
    const res = await apiRequest<PracticeSession>("/practice/sessions", {
      method: "POST",
      body: input,
    });
    return res.data;
  },

  async listSessions(params?: {
    page?: number;
    limit?: number;
    topicId?: string;
    difficulty?: Difficulty;
  }) {
    const res = await apiRequest<PracticeSession[]>("/practice/sessions", {
      params,
    });
    return {
      sessions: res.data,
      pagination: (res.meta?.pagination as PaginationMeta) ?? {
        page: 1,
        limit: 15,
        total: res.data.length,
        totalPages: 1,
      },
    };
  },

  async getSession(id: string) {
    const res = await apiRequest<PracticeSession>(
      `/practice/sessions/${encodeURIComponent(id)}`
    );
    return res.data;
  },

  async updateSession(
    id: string,
    input: {
      completedRounds?: number;
      totalWordsDisplayed?: number;
      fastestIntervalMs?: number | null;
      totalDurationMs?: number;
      rounds?: PracticeRoundRecord[];
    }
  ) {
    const res = await apiRequest<PracticeSession>(
      `/practice/sessions/${encodeURIComponent(id)}`,
      { method: "PATCH", body: input }
    );
    return res.data;
  },

  async completeSession(
    id: string,
    input: {
      completedRounds: number;
      totalWordsDisplayed: number;
      fastestIntervalMs?: number | null;
      totalDurationMs: number;
      status: "COMPLETED" | "ABANDONED";
      rounds: PracticeRoundRecord[];
    }
  ) {
    const res = await apiRequest<PracticeSession>(
      `/practice/sessions/${encodeURIComponent(id)}/complete`,
      { method: "POST", body: input }
    );
    return res.data;
  },
};

export const statisticsApi = {
  async getOverview() {
    const res = await apiRequest<StatisticsOverview>("/statistics/overview");
    return res.data;
  },

  async getProgress() {
    const res = await apiRequest<StatisticsProgress>("/statistics/progress");
    return res.data;
  },

  async getHistory(params?: {
    page?: number;
    limit?: number;
    topicId?: string;
    difficulty?: Difficulty;
  }) {
    const res = await apiRequest<PracticeSession[]>("/statistics/history", {
      params,
    });
    return {
      items: res.data,
      pagination: (res.meta?.pagination as PaginationMeta) ?? {
        page: 1,
        limit: 15,
        total: res.data.length,
        totalPages: 1,
      },
    };
  },

  async getDailySprint() {
    const res = await apiRequest<DailySprint>("/statistics/daily-sprint");
    return res.data;
  },

  async getPersonalBest(sentence: string) {
    const res = await apiRequest<{
      bestSpeedMs: number | null;
      completedRounds: number;
      achievedAt: string | null;
    }>("/statistics/personal-best", { params: { sentence } });
    return res.data;
  },
};

export const settingsApi = {
  async get() {
    const res = await apiRequest<UserSettings>("/settings");
    return res.data;
  },

  async update(input: {
    defaultDifficulty?: Difficulty;
    preferredInitialDurationMs?: number;
    speedReductionMs?: number;
    minDurationMs?: number;
    maxRounds?: number;
    theme?: ThemePreference;
  }) {
    const res = await apiRequest<UserSettings>("/settings", {
      method: "PUT",
      body: input,
    });
    return res.data;
  },
};
