import type { ChunkSize, SpeedEngineConfig } from "./types";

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
 * Groups words into natural spoken phrase chunks (1, 2, or 3 words per beat).
 * Respects natural clause boundaries (commas, semicolons, colons, sentence endings)
 * so phrases read smoothly instead of breaking across pauses.
 */
export function chunkSentence(
  sentence: string,
  chunkSize: ChunkSize = 1
): string[] {
  const words = tokenizeSentence(sentence);
  if (chunkSize <= 1 || words.length <= 1) {
    return words;
  }

  const chunks: string[] = [];
  let buffer: string[] = [];

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    buffer.push(word);

    const endsClause = /[,;:.!?]$/.test(word);
    const remaining = words.length - 1 - i;

    // Avoid leaving a lonely 1-word orphan at the very end when chunkSize >= 2
    const wouldOrphanLastWord =
      buffer.length === chunkSize && remaining === 1 && chunkSize === 2;

    if (
      (buffer.length >= chunkSize && !wouldOrphanLastWord) ||
      endsClause ||
      remaining === 0
    ) {
      chunks.push(buffer.join(" "));
      buffer = [];
    }
  }

  if (buffer.length > 0) {
    chunks.push(buffer.join(" "));
  }

  return chunks;
}

/**
 * Splits a pasted multi-sentence script or paragraph into clean individual
 * sentences for sequential playlist drilling.
 */
export function splitParagraphIntoSentences(paragraph: string): string[] {
  const normalized = paragraph.trim().replace(/\s+/g, " ");
  if (!normalized) return [];

  const matches = normalized.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) ?? [];
  return matches
    .map((s) => s.trim())
    .filter((s) => tokenizeSentence(s).length >= 2);
}

/**
 * Progressive Blind Recall masking:
 * - Rounds 1–2: 0% masked (build rhythm & confidence)
 * - Rounds 3–4: ~33% masked (gentle recall)
 * - Rounds 5–6: ~66% masked (active recall)
 * - Round 7+:   100% masked (pure blind spoken fluency)
 */
export function maskTokenForRound(
  token: string,
  tokenIndex: number,
  roundNumber: number,
  enabled: boolean
): { display: string; isMasked: boolean; maskRatio: number } {
  if (!enabled || roundNumber <= 2) {
    return { display: token, isMasked: false, maskRatio: 0 };
  }

  const maskRatio = roundNumber <= 4 ? 0.34 : roundNumber <= 6 ? 0.67 : 1;

  let shouldMask = false;
  if (maskRatio >= 1) {
    shouldMask = true;
  } else if (maskRatio >= 0.67) {
    shouldMask = tokenIndex % 3 !== 0;
  } else {
    shouldMask = tokenIndex % 3 === 1;
  }

  if (!shouldMask) {
    return { display: token, isMasked: false, maskRatio };
  }

  const masked = token
    .split(" ")
    .map((w) => {
      const trailingPunct = w.match(/[.,!?;:]+$/)?.[0] ?? "";
      return `____${trailingPunct}`;
    })
    .join(" ");

  return { display: masked, isMasked: true, maskRatio };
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
  const safeMin = Math.max(200, Math.min(minDurationMs, initialDurationMs));
  const safeReduction = Math.max(0, reductionMs);
  const raw =
    initialDurationMs - (Math.max(1, roundNumber) - 1) * safeReduction;
  return Math.max(safeMin, raw);
}

/**
 * Computes the exact number of rounds to reach top speed under current settings.
 */
export function calculatePlannedRounds(
  config: Pick<
    SpeedEngineConfig,
    | "initialDurationMs"
    | "reductionMs"
    | "minDurationMs"
    | "maxRounds"
    | "stopAtMinDuration"
  >
): number {
  const safeMax = Math.max(1, config.maxRounds);
  const safeMin = Math.max(
    200,
    Math.min(config.minDurationMs, config.initialDurationMs)
  );
  const safeReduction = Math.max(0, config.reductionMs);

  if (config.stopAtMinDuration === false || safeReduction === 0) {
    return safeMax;
  }

  const roundsToReachMin =
    Math.ceil((config.initialDurationMs - safeMin) / safeReduction) + 1;

  return Math.max(1, Math.min(safeMax, roundsToReachMin));
}

/**
 * Generates a preview schedule of round numbers and their exact durations (ms).
 */
export function buildRoundSchedulePreview(
  config: Pick<
    SpeedEngineConfig,
    | "initialDurationMs"
    | "reductionMs"
    | "minDurationMs"
    | "maxRounds"
    | "stopAtMinDuration"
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
