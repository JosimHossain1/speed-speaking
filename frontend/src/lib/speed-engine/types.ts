import type { Difficulty } from "@/types";

export type EnginePhase =
  | "idle"
  | "running"
  | "round_transition"
  | "paused"
  | "completed"
  | "stopped";

export type PauseReason = "manual" | "visibility" | null;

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
    description: "Comfortable starting pace with steady 100ms step-downs each round.",
    initialDurationMs: 2500,
    reductionMs: 100,
    minDurationMs: 600,
    maxRounds: 20,
  },
  INTERMEDIATE: {
    id: "INTERMEDIATE",
    name: "Intermediate",
    description: "Natural conversational baseline with smooth 50ms acceleration.",
    initialDurationMs: 2000,
    reductionMs: 50,
    minDurationMs: 450,
    maxRounds: 25,
  },
  ADVANCED: {
    id: "ADVANCED",
    name: "Advanced",
    description: "Micro-calibrated 10ms increments for high-speed articulation precision.",
    initialDurationMs: 2000,
    reductionMs: 10,
    minDurationMs: 300,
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
  currentWord: string;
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
