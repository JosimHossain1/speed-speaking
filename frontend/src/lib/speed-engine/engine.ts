import {
  calculatePlannedRounds,
  calculateRoundDuration,
  chunkSentence,
} from "./tokenizer";
import type {
  ClockAdapter,
  CompletedRoundSummary,
  EnginePhase,
  PauseReason,
  SessionSummary,
  SpeedEngineCallbacks,
  SpeedEngineConfig,
  SpeedEngineSnapshot,
} from "./types";

type SnapshotListener = (snapshot: SpeedEngineSnapshot) => void;

function createDefaultClock(): ClockAdapter {
  const hasRaf =
    typeof window !== "undefined" &&
    typeof window.requestAnimationFrame === "function";

  return {
    now: () =>
      typeof performance !== "undefined" ? performance.now() : Date.now(),
    requestFrame: (cb) =>
      hasRaf
        ? window.requestAnimationFrame(cb)
        : (setTimeout(cb, 16) as unknown as number),
    cancelFrame: (id) => {
      if (hasRaf) {
        window.cancelAnimationFrame(id);
      } else {
        clearTimeout(id);
      }
    },
  };
}

/**
 * ProgressiveSpeedEngine
 *
 * Framework-agnostic, drift-free speaking pace engine driven by monotonic
 * timestamps rather than chained setTimeout calls.
 */
export class ProgressiveSpeedEngine {
  private readonly config: Required<SpeedEngineConfig>;
  private readonly words: string[];
  private readonly clock: ClockAdapter;
  private readonly callbacks: SpeedEngineCallbacks;
  private readonly listeners = new Set<SnapshotListener>();

  private phase: EnginePhase = "idle";
  private previousActivePhase: "running" | "round_transition" | null = null;
  private pauseReason: PauseReason = null;

  private currentRound = 1;
  private currentWordIndex = 0;
  private currentWordDurationMs: number;
  private plannedTotalRounds: number;

  private roundAnchorTimestamp = 0;
  private transitionAnchorTimestamp = 0;
  private pausedAtTimestamp: number | null = null;
  private activeTimeAccumulatedMs = 0;
  private activeSegmentStartTimestamp = 0;

  private wordProgress = 0;
  private transitionRemainingMs = 0;
  private totalWordsDisplayed = 0;
  private fastestIntervalMs: number | null = null;
  private roundsHistory: CompletedRoundSummary[] = [];

  private frameId: number | null = null;
  private visibilityListenerAttached = false;
  private sessionEndedEmitted = false;

  constructor(
    config: SpeedEngineConfig,
    callbacks: SpeedEngineCallbacks = {},
    clock?: ClockAdapter
  ) {
    const safeInitial = Math.max(200, Math.round(config.initialDurationMs));
    const safeMin = Math.max(
      200,
      Math.min(safeInitial, Math.round(config.minDurationMs))
    );
    const safeReduction = Math.max(0, Math.round(config.reductionMs));
    const safeMaxRounds = Math.max(1, Math.round(config.maxRounds));

    this.config = {
      sentence: config.sentence.trim(),
      initialDurationMs: safeInitial,
      reductionMs: safeReduction,
      minDurationMs: safeMin,
      maxRounds: safeMaxRounds,
      difficulty: config.difficulty,
      chunkSize: config.chunkSize ?? 1,
      roundTransitionMs: config.roundTransitionMs ?? 0,
      stopAtMinDuration: config.stopAtMinDuration ?? true,
      continuousAtMinDuration: config.continuousAtMinDuration ?? true,
      autoPauseOnHidden: config.autoPauseOnHidden ?? true,
    };

    this.words = chunkSentence(this.config.sentence, this.config.chunkSize);
    if (this.words.length === 0) {
      throw new Error("ProgressiveSpeedEngine requires a non-empty sentence.");
    }

    this.clock = clock ?? createDefaultClock();
    this.callbacks = callbacks;
    this.currentWordDurationMs = calculateRoundDuration(
      1,
      this.config.initialDurationMs,
      this.config.reductionMs,
      this.config.minDurationMs
    );
    this.plannedTotalRounds = calculatePlannedRounds(this.config);

    this.attachVisibilityListener();
  }

  public subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): SpeedEngineSnapshot {
    const isTransition = this.phase === "round_transition";
    const isAtMaxSpeed = this.currentWordDurationMs <= this.config.minDurationMs;
    const hasNextRound =
      this.config.continuousAtMinDuration ||
      this.currentRound < this.plannedTotalRounds;

    const nextRound = hasNextRound ? this.currentRound + 1 : null;
    const nextRoundDurationMs =
      nextRound !== null
        ? calculateRoundDuration(
            nextRound,
            this.config.initialDurationMs,
            this.config.reductionMs,
            this.config.minDurationMs
          )
        : null;

    const roundProgress =
      this.phase === "completed"
        ? 1
        : this.phase === "idle"
          ? 0
          : isTransition
            ? 1
            : Math.min(
                1,
                (this.currentWordIndex + this.wordProgress) / this.words.length
              );

    const completedRounds = this.roundsHistory.filter((r) => r.completed).length;

    // Progress fills smoothly toward top speed (minDurationMs), staying at 100% while looping at max speed
    const overallProgress =
      this.phase === "completed" || isAtMaxSpeed
        ? 1
        : Math.min(
            1,
            (completedRounds + (isTransition ? 0 : roundProgress)) /
              this.plannedTotalRounds
          );

    const nextWordIndex =
      this.currentWordIndex + 1 < this.words.length
        ? this.currentWordIndex + 1
        : hasNextRound
          ? 0
          : null;

    return {
      phase: this.phase,
      previousActivePhase: this.previousActivePhase,
      pauseReason: this.pauseReason,
      sentence: this.config.sentence,
      words: this.words,
      chunkSize: this.config.chunkSize,
      currentWord: this.words[this.currentWordIndex] ?? this.words[0],
      nextWord: nextWordIndex !== null ? this.words[nextWordIndex] ?? null : null,
      currentWordIndex: this.currentWordIndex,
      totalWords: this.words.length,
      currentRound: this.currentRound,
      nextRound,
      nextRoundDurationMs,
      currentWordDurationMs: this.currentWordDurationMs,
      isAtMaxSpeed,
      continuousAtMinDuration: this.config.continuousAtMinDuration,
      difficulty: this.config.difficulty,
      wordProgress: this.wordProgress,
      roundProgress,
      overallProgress,
      plannedTotalRounds: this.plannedTotalRounds,
      completedRounds,
      totalWordsDisplayed: this.totalWordsDisplayed,
      fastestIntervalMs: this.fastestIntervalMs,
      elapsedActiveMs: this.getElapsedActiveMs(),
      transitionRemainingMs: this.transitionRemainingMs,
      roundsHistory: [...this.roundsHistory],
    };
  }

  public start(): void {
    if (this.phase === "running" || this.phase === "round_transition") {
      return;
    }

    if (this.phase === "paused") {
      this.resume();
      return;
    }

    this.resetInternalState();
    const now = this.clock.now();
    this.phase = "running";
    this.roundAnchorTimestamp = now;
    this.activeSegmentStartTimestamp = now;
    this.totalWordsDisplayed = 1;

    this.callbacks.onWordChange?.(
      this.words[0],
      0,
      this.currentRound,
      this.currentWordDurationMs
    );

    this.emit();
    this.scheduleNextTick();
  }

  public pause(reason: PauseReason = "manual"): void {
    if (this.phase !== "running" && this.phase !== "round_transition") {
      return;
    }

    const now = this.clock.now();
    this.activeTimeAccumulatedMs += Math.max(
      0,
      now - this.activeSegmentStartTimestamp
    );
    this.previousActivePhase = this.phase;
    this.phase = "paused";
    this.pauseReason = reason;
    this.pausedAtTimestamp = now;

    this.cancelScheduledTick();
    this.emit();
  }

  public resume(): void {
    if (this.phase !== "paused" || this.pausedAtTimestamp === null) {
      return;
    }

    const now = this.clock.now();
    const pausedDuration = Math.max(0, now - this.pausedAtTimestamp);

    if (this.previousActivePhase === "running") {
      this.roundAnchorTimestamp += pausedDuration;
    } else if (this.previousActivePhase === "round_transition") {
      this.transitionAnchorTimestamp += pausedDuration;
    }

    this.phase = this.previousActivePhase ?? "running";
    this.previousActivePhase = null;
    this.pauseReason = null;
    this.pausedAtTimestamp = null;
    this.activeSegmentStartTimestamp = now;

    this.emit();
    this.scheduleNextTick();
  }

  public togglePause(): void {
    if (this.phase === "paused") {
      this.resume();
    } else if (this.phase === "running" || this.phase === "round_transition") {
      this.pause("manual");
    }
  }

  public restart(): void {
    this.cancelScheduledTick();
    this.resetInternalState();
    this.start();
  }

  public stop(): SessionSummary {
    this.cancelScheduledTick();
    const now = this.clock.now();

    if (this.phase === "running" || this.phase === "round_transition") {
      this.activeTimeAccumulatedMs += Math.max(
        0,
        now - this.activeSegmentStartTimestamp
      );
    }

    if (
      this.phase === "running" ||
      (this.phase === "paused" && this.previousActivePhase === "running")
    ) {
      const alreadyRecorded = this.roundsHistory.some(
        (r) => r.roundNumber === this.currentRound
      );
      if (!alreadyRecorded && this.totalWordsDisplayed > 0) {
        const wordsInCurrentRound = this.currentWordIndex + 1;
        this.roundsHistory.push({
          roundNumber: this.currentRound,
          wordDurationMs: this.currentWordDurationMs,
          wordsDisplayed: wordsInCurrentRound,
          completed: false,
          durationMs: Math.round(wordsInCurrentRound * this.currentWordDurationMs),
        });
      }
    }

    this.phase = "stopped";
    this.pauseReason = null;
    this.previousActivePhase = null;

    const completedCount = this.roundsHistory.filter((r) => r.completed).length;
    const finalStatus =
      this.config.continuousAtMinDuration && completedCount > 0
        ? "COMPLETED"
        : "ABANDONED";

    const summary = this.buildSummary(finalStatus);
    this.emit();
    this.emitSessionEndOnce(summary);
    return summary;
  }

  public tick(): void {
    if (this.phase !== "running" && this.phase !== "round_transition") {
      return;
    }

    const now = this.clock.now();

    if (this.phase === "running") {
      const elapsedInRound = Math.max(0, now - this.roundAnchorTimestamp);
      const totalRoundDuration = this.words.length * this.currentWordDurationMs;

      if (elapsedInRound >= totalRoundDuration) {
        this.completeCurrentRound(now);
        return;
      }

      const targetWordIndex = Math.min(
        this.words.length - 1,
        Math.floor(elapsedInRound / this.currentWordDurationMs)
      );

      if (targetWordIndex > this.currentWordIndex) {
        const wordsAdvanced = targetWordIndex - this.currentWordIndex;
        this.currentWordIndex = targetWordIndex;
        this.totalWordsDisplayed += wordsAdvanced;
        this.callbacks.onWordChange?.(
          this.words[this.currentWordIndex],
          this.currentWordIndex,
          this.currentRound,
          this.currentWordDurationMs
        );
      }

      const elapsedInCurrentWord =
        elapsedInRound - this.currentWordIndex * this.currentWordDurationMs;
      this.wordProgress = Math.max(
        0,
        Math.min(1, elapsedInCurrentWord / this.currentWordDurationMs)
      );

      this.emit();
      this.scheduleNextTick();
      return;
    }

    if (this.phase === "round_transition") {
      const elapsedTransition = Math.max(
        0,
        now - this.transitionAnchorTimestamp
      );
      this.transitionRemainingMs = Math.max(
        0,
        this.config.roundTransitionMs - elapsedTransition
      );

      if (elapsedTransition >= this.config.roundTransitionMs) {
        this.beginNextRound(now);
        return;
      }

      this.emit();
      this.scheduleNextTick();
    }
  }

  public destroy(): void {
    this.cancelScheduledTick();
    this.detachVisibilityListener();
    this.listeners.clear();
  }

  private completeCurrentRound(now: number): void {
    const remainingWordsInRound = this.words.length - 1 - this.currentWordIndex;
    if (remainingWordsInRound > 0) {
      this.totalWordsDisplayed += remainingWordsInRound;
    }

    const roundSummary: CompletedRoundSummary = {
      roundNumber: this.currentRound,
      wordDurationMs: this.currentWordDurationMs,
      wordsDisplayed: this.words.length,
      completed: true,
      durationMs: this.words.length * this.currentWordDurationMs,
    };

    this.roundsHistory.push(roundSummary);
    this.fastestIntervalMs =
      this.fastestIntervalMs === null
        ? this.currentWordDurationMs
        : Math.min(this.fastestIntervalMs, this.currentWordDurationMs);

    this.callbacks.onRoundComplete?.(roundSummary);

    // Only auto-end when continuousAtMinDuration is explicitly disabled
    const reachedFinalRound =
      !this.config.continuousAtMinDuration &&
      this.currentRound >= this.plannedTotalRounds;

    if (reachedFinalRound) {
      this.activeTimeAccumulatedMs += Math.max(
        0,
        now - this.activeSegmentStartTimestamp
      );
      this.wordProgress = 1;
      this.phase = "completed";
      this.cancelScheduledTick();
      const summary = this.buildSummary("COMPLETED");
      this.emit();
      this.emitSessionEndOnce(summary);
      return;
    }

    if (this.config.roundTransitionMs <= 0) {
      this.beginNextRound(now);
      return;
    }

    this.phase = "round_transition";
    this.wordProgress = 1;
    this.transitionAnchorTimestamp = now;
    this.transitionRemainingMs = this.config.roundTransitionMs;
    this.emit();
    this.scheduleNextTick();
  }

  private beginNextRound(now: number): void {
    this.currentRound += 1;
    this.currentWordIndex = 0;
    this.wordProgress = 0;
    this.transitionRemainingMs = 0;
    this.currentWordDurationMs = calculateRoundDuration(
      this.currentRound,
      this.config.initialDurationMs,
      this.config.reductionMs,
      this.config.minDurationMs
    );
    this.phase = "running";
    this.roundAnchorTimestamp = now;
    this.totalWordsDisplayed += 1;

    this.callbacks.onWordChange?.(
      this.words[0],
      0,
      this.currentRound,
      this.currentWordDurationMs
    );

    this.emit();
    this.scheduleNextTick();
  }

  private resetInternalState(): void {
    this.phase = "idle";
    this.previousActivePhase = null;
    this.pauseReason = null;
    this.currentRound = 1;
    this.currentWordIndex = 0;
    this.currentWordDurationMs = calculateRoundDuration(
      1,
      this.config.initialDurationMs,
      this.config.reductionMs,
      this.config.minDurationMs
    );
    this.roundAnchorTimestamp = 0;
    this.transitionAnchorTimestamp = 0;
    this.pausedAtTimestamp = null;
    this.activeTimeAccumulatedMs = 0;
    this.activeSegmentStartTimestamp = 0;
    this.wordProgress = 0;
    this.transitionRemainingMs = 0;
    this.totalWordsDisplayed = 0;
    this.fastestIntervalMs = null;
    this.roundsHistory = [];
    this.sessionEndedEmitted = false;
  }

  private getElapsedActiveMs(): number {
    if (this.phase === "running" || this.phase === "round_transition") {
      return Math.round(
        this.activeTimeAccumulatedMs +
          Math.max(0, this.clock.now() - this.activeSegmentStartTimestamp)
      );
    }
    return Math.round(this.activeTimeAccumulatedMs);
  }

  private buildSummary(status: "COMPLETED" | "ABANDONED"): SessionSummary {
    const completed = this.roundsHistory.filter((r) => r.completed);
    const highestCompletedRound =
      completed.length > 0
        ? Math.max(...completed.map((r) => r.roundNumber))
        : 0;

    return {
      sentence: this.config.sentence,
      words: [...this.words],
      difficulty: this.config.difficulty,
      initialDurationMs: this.config.initialDurationMs,
      reductionMs: this.config.reductionMs,
      minDurationMs: this.config.minDurationMs,
      maxRounds: this.config.maxRounds,
      completedRounds: completed.length,
      highestCompletedRound,
      totalWordsDisplayed: this.totalWordsDisplayed,
      fastestIntervalMs: this.fastestIntervalMs,
      totalDurationMs: this.getElapsedActiveMs(),
      status,
      rounds: [...this.roundsHistory],
    };
  }

  private emitSessionEndOnce(summary: SessionSummary): void {
    if (this.sessionEndedEmitted) return;
    this.sessionEndedEmitted = true;
    this.callbacks.onSessionEnd?.(summary);
  }

  private emit(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  private scheduleNextTick(): void {
    this.cancelScheduledTick();
    this.frameId = this.clock.requestFrame(() => {
      this.frameId = null;
      this.tick();
    });
  }

  private cancelScheduledTick(): void {
    if (this.frameId !== null) {
      this.clock.cancelFrame(this.frameId);
      this.frameId = null;
    }
  }

  private handleVisibilityChange = (): void => {
    if (
      typeof document !== "undefined" &&
      document.hidden &&
      (this.phase === "running" || this.phase === "round_transition")
    ) {
      this.pause("visibility");
    }
  };

  private attachVisibilityListener(): void {
    if (
      this.config.autoPauseOnHidden &&
      !this.visibilityListenerAttached &&
      typeof document !== "undefined"
    ) {
      document.addEventListener("visibilitychange", this.handleVisibilityChange);
      this.visibilityListenerAttached = true;
    }
  }

  private detachVisibilityListener(): void {
    if (this.visibilityListenerAttached && typeof document !== "undefined") {
      document.removeEventListener(
        "visibilitychange",
        this.handleVisibilityChange
      );
      this.visibilityListenerAttached = false;
    }
  }
}
