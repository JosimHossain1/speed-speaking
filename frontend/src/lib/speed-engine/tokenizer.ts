import type { SpeedEngineConfig } from "./types";

/**
 * Splits a sentence into spoken word tokens while preserving natural punctuation
 * (periods, commas, question marks, contractions, hyphens, quotes).
 */
export function tokenizeSentence(sentence: string): string[] {
  return sentence
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .filter((token) => token.length > 0);
}

/**
 * Computes the word interval in milliseconds for a given 1-based round number.
 * Guarantees the interval never drops below `minDurationMs` and is never negative.
 */
export function calculateRoundDuration(
  roundNumber: number,
  initialDurationMs: number,
  reductionMs: number,
  minDurationMs: number
): number {
  const safeMin = Math.max(100, Math.min(minDurationMs, initialDurationMs));
  const safeReduction = Math.max(0, reductionMs);
  const raw = initialDurationMs - (Math.max(1, roundNumber) - 1) * safeReduction;
  return Math.max(safeMin, raw);
}

/**
 * Computes the exact number of rounds that will run under the current settings,
 * stopping either when maxRounds is reached or after completing the round at minDurationMs.
 */
export function calculatePlannedRounds(config: Pick<
  SpeedEngineConfig,
  "initialDurationMs" | "reductionMs" | "minDurationMs" | "maxRounds" | "stopAtMinDuration"
>): number {
  const safeMax = Math.max(1, config.maxRounds);
  const safeMin = Math.max(100, Math.min(config.minDurationMs, config.initialDurationMs));
  const safeReduction = Math.max(0, config.reductionMs);

  if (config.stopAtMinDuration === false || safeReduction === 0) {
    return safeMax;
  }

  const roundsToReachMin =
    Math.ceil((config.initialDurationMs - safeMin) / safeReduction) + 1;

  return Math.max(1, Math.min(safeMax, roundsToReachMin));
}

/**
 * Generates a preview schedule of round numbers and their exact word durations (ms).
 */
export function buildRoundSchedulePreview(
  config: Pick<
    SpeedEngineConfig,
    "initialDurationMs" | "reductionMs" | "minDurationMs" | "maxRounds" | "stopAtMinDuration"
  >
): Array<{ round: number; durationMs: number }> {
  const total = calculatePlannedRounds(config);
  const schedule: Array<{ round: number; durationMs: number }> = [];
  for (let r = 1; r <= total; r += 1) {
    schedule.push({
      round: r,
      durationMs: calculateRoundDuration(
        r,
        config.initialDurationMs,
        config.reductionMs,
        config.minDurationMs
      ),
    });
  }
  return schedule;
}
