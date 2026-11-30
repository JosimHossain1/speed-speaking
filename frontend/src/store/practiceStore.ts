"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Difficulty } from "@/types";
import type { ChunkSize, SessionSummary } from "@/lib/speed-engine";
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
  chunkSize: ChunkSize;
  ghostPreviewEnabled: boolean;
  blindFadeOutEnabled: boolean;
  metronomeEnabled: boolean;
  shadowingRoundOne: boolean;
  micEnabled: boolean;
}

export interface PlaylistItem {
  topicId: string | null;
  topicName: string;
  topicSlug: string | null;
  sentenceId: string | null;
  userSentenceId: string | null;
  sentenceText: string;
  difficulty: Difficulty;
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
  playlist: PlaylistItem[];
  playlistIndex: number;
  playlistTitle: string | null;
  setConfig: (partial: Partial<ActivePracticeConfig>) => void;
  applyProfile: (difficulty: Difficulty) => void;
  setLastResult: (result: LastSessionResult | null) => void;
  startPlaylist: (title: string, items: PlaylistItem[]) => void;
  advancePlaylist: () => boolean;
  clearPlaylist: () => void;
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
  chunkSize: 1,
  ghostPreviewEnabled: true,
  blindFadeOutEnabled: false,
  metronomeEnabled: false,
  shadowingRoundOne: false,
  micEnabled: true,
};

export const usePracticeStore = create<PracticeState>()(
  persist(
    (set, get) => ({
      config: DEFAULT_CONFIG,
      lastResult: null,
      playlist: [],
      playlistIndex: 0,
      playlistTitle: null,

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

      startPlaylist: (title, items) => {
        if (items.length === 0) return;
        const first = items[0];
        set((state) => ({
          playlist: items,
          playlistIndex: 0,
          playlistTitle: title,
          config: {
            ...state.config,
            topicId: first.topicId,
            topicName: first.topicName,
            topicSlug: first.topicSlug,
            sentenceId: first.sentenceId,
            userSentenceId: first.userSentenceId,
            sentenceText: first.sentenceText,
            difficulty: first.difficulty,
          },
        }));
      },

      advancePlaylist: () => {
        const { playlist, playlistIndex } = get();
        const nextIdx = playlistIndex + 1;
        if (nextIdx >= playlist.length) {
          set({ playlist: [], playlistIndex: 0, playlistTitle: null });
          return false;
        }
        const next = playlist[nextIdx];
        set((state) => ({
          playlistIndex: nextIdx,
          config: {
            ...state.config,
            topicId: next.topicId,
            topicName: next.topicName,
            topicSlug: next.topicSlug,
            sentenceId: next.sentenceId,
            userSentenceId: next.userSentenceId,
            sentenceText: next.sentenceText,
            difficulty: next.difficulty,
          },
        }));
        return true;
      },

      clearPlaylist: () =>
        set({ playlist: [], playlistIndex: 0, playlistTitle: null }),
    }),
    {
      name: "speed-speaking-practice-store",
      version: 6,
      migrate: (persistedState: unknown) => {
        const state = persistedState as Partial<PracticeState> | undefined;
        if (!state?.config) {
          return {
            config: DEFAULT_CONFIG,
            lastResult: null,
            playlist: [],
            playlistIndex: 0,
            playlistTitle: null,
          };
        }
        return {
          ...state,
          playlist: state.playlist ?? [],
          playlistIndex: state.playlistIndex ?? 0,
          playlistTitle: state.playlistTitle ?? null,
          config: {
            ...DEFAULT_CONFIG,
            ...state.config,
            reductionMs: 200,
            minDurationMs: 200,
            roundTransitionMs: 0,
            chunkSize: state.config.chunkSize ?? 1,
            ghostPreviewEnabled: state.config.ghostPreviewEnabled ?? true,
            blindFadeOutEnabled: state.config.blindFadeOutEnabled ?? false,
            metronomeEnabled: state.config.metronomeEnabled ?? false,
            shadowingRoundOne: state.config.shadowingRoundOne ?? false,
            micEnabled: state.config.micEnabled ?? true,
          },
        };
      },
    }
  )
);
