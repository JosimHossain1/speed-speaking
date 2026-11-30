import type { Difficulty } from "@/types";

export type EnginePhase =
  | "idle"
  | "running"
  | "round_transition"
  | "paused"
  | "completed"
  | "stopped";

export type PauseReason = "manual" | "visibility" | null;

export type ChunkSize = 1 | 2 | 3;

export interface SpeedProfilePreset {
  id: Difficulty;
  name: string;
  description: string;
  initialDurationMs: number;
  reductionMs: number;
  minDurationMs: number;
  maxRounds: number;
}

export const SPEED_PROFILES: Record<Difficulty, SpeedProfilePreset> = {
  BEGINNER: {
    id: "BEGINNER",
    name: "Beginner",
    description: "Starts at 2500ms and drops 200ms per round down to 200ms.",
    initialDurationMs: 2500,
    reductionMs: 200,
    minDurationMs: 200,
    maxRounds: 20,
  },
  INTERMEDIATE: {
    id: "INTERMEDIATE",
    name: "Intermediate",
    description: "Starts at 2000ms and drops 200ms per round down to 200ms.",
    initialDurationMs: 2000,
    reductionMs: 200,
    minDurationMs: 200,
    maxRounds: 25,
  },
  ADVANCED: {
    id: "ADVANCED",
    name: "Advanced",
    description: "Starts at 1600ms and drops 200ms per round down to 200ms.",
    initialDurationMs: 1600,
    reductionMs: 200,
    minDurationMs: 200,
    maxRounds: 35,
  },
};

export interface SpeedEngineConfig {
  sentence: string;
  initialDurationMs: number;
  reductionMs: number;
  minDurationMs: number;
  maxRounds: number;
  difficulty: Difficulty;
  chunkSize?: ChunkSize;
  roundTransitionMs?: number;
  stopAtMinDuration?: boolean;
  /**
   * When true (default), once word duration reaches minDurationMs (top speed),
   * the engine automatically repeats the sentence continuously at that top speed
   * until the user explicitly stops the session.
   */
  continuousAtMinDuration?: boolean;
  autoPauseOnHidden?: boolean;
}

export interface CompletedRoundSummary {
  roundNumber: number;
  wordDurationMs: number;
  wordsDisplayed: number;
  completed: boolean;
  durationMs: number;
}

export interface SessionSummary {
  sentence: string;
  words: string[];
  difficulty: Difficulty;
  initialDurationMs: number;
  reductionMs: number;
  minDurationMs: number;
  maxRounds: number;
  completedRounds: number;
  highestCompletedRound: number;
  totalWordsDisplayed: number;
  fastestIntervalMs: number | null;
  totalDurationMs: number;
  status: "COMPLETED" | "ABANDONED";
  rounds: CompletedRoundSummary[];
}

export interface SpeedEngineSnapshot {
  phase: EnginePhase;
  previousActivePhase: "running" | "round_transition" | null;
  pauseReason: PauseReason;
  sentence: string;
  words: string[];
  chunkSize: ChunkSize;
  currentWord: string;
  nextWord: string | null;
  currentWordIndex: number; // 0-based
  totalWords: number;
  currentRound: number; // 1-based
  nextRound: number | null;
  nextRoundDurationMs: number | null;
  currentWordDurationMs: number;
  isAtMaxSpeed: boolean;
  continuousAtMinDuration: boolean;
  difficulty: Difficulty;
  wordProgress: number; // 0..1 within current word
  roundProgress: number; // 0..1 within current round
  overallProgress: number; // 0..1 progress toward top speed
  plannedTotalRounds: number;
  completedRounds: number;
  totalWordsDisplayed: number;
  fastestIntervalMs: number | null;
  elapsedActiveMs: number;
  transitionRemainingMs: number;
  roundsHistory: CompletedRoundSummary[];
}

export interface SpeedEngineCallbacks {
  onWordChange?: (word: string, wordIndex: number, round: number, durationMs: number) => void;
  onRoundComplete?: (round: CompletedRoundSummary) => void;
  onSessionEnd?: (summary: SessionSummary) => void;
}

export interface ClockAdapter {
  now: () => number;
  requestFrame: (cb: () => void) => number;
  cancelFrame: (id: number) => void;
}
