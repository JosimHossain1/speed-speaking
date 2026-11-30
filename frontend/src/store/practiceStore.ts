"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Difficulty } from "@/types";
import type { SessionSummary } from "@/lib/speed-engine";
import { SPEED_PROFILES } from "@/lib/speed-engine";

export interface ActivePracticeConfig {
  topicId: string | null;
  topicName: string;
  topicSlug: string | null;
  sentenceId: string | null;
  userSentenceId: string | null;
  sentenceText: string;
  difficulty: Difficulty;
  initialDurationMs: number;
  reductionMs: number;
  minDurationMs: number;
  maxRounds: number;
  roundTransitionMs: number;
  micEnabled: boolean;
}

export interface LastSessionResult extends SessionSummary {
  topicName: string;
  topicSlug: string | null;
  savedSessionId: string | null;
  savedToAccount: boolean;
  completedAtIso: string;
  voiceCoveragePct?: number | null;
}

interface PracticeState {
  config: ActivePracticeConfig;
  lastResult: LastSessionResult | null;
  setConfig: (partial: Partial<ActivePracticeConfig>) => void;
  applyProfile: (difficulty: Difficulty) => void;
  setLastResult: (result: LastSessionResult | null) => void;
}

const DEFAULT_CONFIG: ActivePracticeConfig = {
  topicId: null,
  topicName: "Daily Life",
  topicSlug: "daily-life",
  sentenceId: null,
  userSentenceId: null,
  sentenceText: "I want to improve my English speaking skills.",
  difficulty: "INTERMEDIATE",
  initialDurationMs: SPEED_PROFILES.INTERMEDIATE.initialDurationMs,
  reductionMs: SPEED_PROFILES.INTERMEDIATE.reductionMs,
  minDurationMs: SPEED_PROFILES.INTERMEDIATE.minDurationMs,
  maxRounds: SPEED_PROFILES.INTERMEDIATE.maxRounds,
  roundTransitionMs: 0,
  micEnabled: true,
};

export const usePracticeStore = create<PracticeState>()(
  persist(
    (set) => ({
      config: DEFAULT_CONFIG,
      lastResult: null,

      setConfig: (partial) =>
        set((state) => ({
          config: { ...state.config, ...partial },
        })),

      applyProfile: (difficulty) => {
        const profile = SPEED_PROFILES[difficulty];
        set((state) => ({
          config: {
            ...state.config,
            difficulty,
            initialDurationMs: profile.initialDurationMs,
            reductionMs: profile.reductionMs,
            minDurationMs: profile.minDurationMs,
            maxRounds: profile.maxRounds,
          },
        }));
      },

      setLastResult: (result) => set({ lastResult: result }),
    }),
    {
      name: "speed-speaking-practice-store",
      version: 5,
      migrate: (persistedState: unknown) => {
        const state = persistedState as Partial<PracticeState> | undefined;
        if (!state?.config) return { config: DEFAULT_CONFIG, lastResult: null };
        return {
          ...state,
          config: {
            ...state.config,
            reductionMs: 200,
            minDurationMs: 200,
            roundTransitionMs: 0,
            micEnabled: state.config.micEnabled ?? true,
          },
        };
      },
    }
  )
);
