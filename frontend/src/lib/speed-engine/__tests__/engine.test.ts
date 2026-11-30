import { describe, expect, it, mock } from "bun:test";
import {
  ProgressiveSpeedEngine,
  SPEED_PROFILES,
  calculatePlannedRounds,
  calculateRoundDuration,
  chunkSentence,
  maskTokenForRound,
  splitParagraphIntoSentences,
  tokenizeSentence,
  type ClockAdapter,
  type SessionSummary,
} from "../index";

function createFakeClock(startTime = 0) {
  let current = startTime;
  let nextId = 1;
  const clock: ClockAdapter = {
    now: () => current,
    requestFrame: () => nextId++,
    cancelFrame: () => {},
  };

  return {
    clock,
    advance(ms: number) {
      current += ms;
    },
  };
}

describe("Speed profiles & calculations", () => {
  it("defines exact Beginner, Intermediate, and Advanced profiles with 200ms step-down", () => {
    expect(SPEED_PROFILES.BEGINNER.initialDurationMs).toBe(2500);
    expect(SPEED_PROFILES.BEGINNER.reductionMs).toBe(200);

    expect(SPEED_PROFILES.INTERMEDIATE.initialDurationMs).toBe(2000);
    expect(SPEED_PROFILES.INTERMEDIATE.reductionMs).toBe(200);

    expect(SPEED_PROFILES.ADVANCED.initialDurationMs).toBe(1600);
    expect(SPEED_PROFILES.ADVANCED.reductionMs).toBe(200);
  });

  it("tokenizes sentences while preserving punctuation", () => {
    expect(
      tokenizeSentence("I want to improve my English speaking skills.")
    ).toEqual([
      "I",
      "want",
      "to",
      "improve",
      "my",
      "English",
      "speaking",
      "skills.",
    ]);
  });

  it("never computes an interval lower than minDurationMs or negative, flooring at 200ms", () => {
    expect(calculateRoundDuration(1, 2000, 200, 200)).toBe(2000);
    expect(calculateRoundDuration(2, 2000, 200, 200)).toBe(1800);
    expect(calculateRoundDuration(10, 2000, 200, 200)).toBe(200);
    expect(calculateRoundDuration(11, 2000, 200, 200)).toBe(200);
    expect(calculateRoundDuration(50, 2000, 200, 200)).toBe(200);
    expect(calculateRoundDuration(99, 500, 300, 0)).toBe(200);
  });

  it("calculates planned rounds stopping at minDurationMs or maxRounds", () => {
    expect(
      calculatePlannedRounds({
        initialDurationMs: 2000,
        reductionMs: 100,
        minDurationMs: 1700,
        maxRounds: 20,
      })
    ).toBe(4);

    expect(
      calculatePlannedRounds({
        initialDurationMs: 2000,
        reductionMs: 50,
        minDurationMs: 500,
        maxRounds: 5,
      })
    ).toBe(5);
  });
});

describe("ProgressiveSpeedEngine", () => {
  it("flows seamlessly between rounds without transition screen and loops continuously at max speed until stopped", () => {
    const fake = createFakeClock(1000);
    let finalSummary: SessionSummary | null = null;
    const roundCompleted = mock(() => {});

    const engine = new ProgressiveSpeedEngine(
      {
        sentence: "Speak clearly now.",
        initialDurationMs: 2000,
        reductionMs: 100,
        minDurationMs: 1800,
        maxRounds: 3,
        difficulty: "INTERMEDIATE",
        autoPauseOnHidden: false,
      },
      {
        onRoundComplete: roundCompleted,
        onSessionEnd: (summary) => {
          finalSummary = summary;
        },
      },
      fake.clock
    );

    engine.start();
    expect(engine.getSnapshot().currentWord).toBe("Speak");
    expect(engine.getSnapshot().currentRound).toBe(1);
    expect(engine.getSnapshot().currentWordDurationMs).toBe(2000);
    expect(engine.getSnapshot().isAtMaxSpeed).toBe(false);

    // Advance through Round 1 (3 * 2000ms = 6000ms) -> flows straight to Round 2 without transition screen
    fake.advance(6000);
    engine.tick();
    expect(roundCompleted).toHaveBeenCalledTimes(1);
    expect(engine.getSnapshot().phase).toBe("running");
    expect(engine.getSnapshot().currentRound).toBe(2);
    expect(engine.getSnapshot().currentWordDurationMs).toBe(1900);
    expect(engine.getSnapshot().currentWord).toBe("Speak");

    // Advance through Round 2 (3 * 1900ms = 5700ms) -> Round 3 hits minDurationMs (1800ms = max speed)
    fake.advance(5700);
    engine.tick();
    expect(engine.getSnapshot().phase).toBe("running");
    expect(engine.getSnapshot().currentRound).toBe(3);
    expect(engine.getSnapshot().currentWordDurationMs).toBe(1800);
    expect(engine.getSnapshot().isAtMaxSpeed).toBe(true);

    // Advance through Round 3 (3 * 1800ms = 5400ms) -> repeats automatically at 1800ms in Round 4
    fake.advance(5400);
    engine.tick();
    expect(engine.getSnapshot().phase).toBe("running");
    expect(engine.getSnapshot().currentRound).toBe(4);
    expect(engine.getSnapshot().currentWordDurationMs).toBe(1800);
    expect(engine.getSnapshot().isAtMaxSpeed).toBe(true);

    // Advance through Round 4 -> repeats automatically in Round 5 until user stops
    fake.advance(5400);
    engine.tick();
    expect(engine.getSnapshot().phase).toBe("running");
    expect(engine.getSnapshot().currentRound).toBe(5);
    expect(engine.getSnapshot().currentWordDurationMs).toBe(1800);

    // User stops manually -> session completes cleanly with COMPLETED status
    const summary = engine.stop();
    expect(summary.status).toBe("COMPLETED");
    expect(summary.completedRounds).toBe(4);
    expect(summary.fastestIntervalMs).toBe(1800);
    expect(finalSummary).not.toBeNull();

    engine.destroy();
  });

  it("supports finite mode when continuousAtMinDuration is explicitly false", () => {
    const fake = createFakeClock(0);
    const engine = new ProgressiveSpeedEngine(
      {
        sentence: "One two",
        initialDurationMs: 1000,
        reductionMs: 100,
        minDurationMs: 900,
        maxRounds: 5,
        difficulty: "INTERMEDIATE",
        roundTransitionMs: 0,
        continuousAtMinDuration: false,
        autoPauseOnHidden: false,
      },
      {},
      fake.clock
    );

    engine.start();
    fake.advance(2000); // Finish Round 1 (1000ms)
    engine.tick();
    expect(engine.getSnapshot().currentRound).toBe(2);

    fake.advance(1800); // Finish Round 2 (900ms) -> auto completes
    engine.tick();
    expect(engine.getSnapshot().phase).toBe("completed");
    expect(engine.getSnapshot().completedRounds).toBe(2);
    engine.destroy();
  });

  it("pauses and resumes cleanly without losing remaining word time or inflating active duration", () => {
    const fake = createFakeClock(0);
    const engine = new ProgressiveSpeedEngine(
      {
        sentence: "One two",
        initialDurationMs: 2000,
        reductionMs: 100,
        minDurationMs: 1000,
        maxRounds: 5,
        difficulty: "BEGINNER",
        roundTransitionMs: 0,
        autoPauseOnHidden: false,
      },
      {},
      fake.clock
    );

    engine.start();
    fake.advance(1200);
    engine.tick();
    expect(engine.getSnapshot().currentWord).toBe("One");

    engine.pause("manual");
    expect(engine.getSnapshot().phase).toBe("paused");
    expect(engine.getSnapshot().elapsedActiveMs).toBe(1200);

    fake.advance(10000);
    expect(engine.getSnapshot().elapsedActiveMs).toBe(1200);

    engine.resume();
    expect(engine.getSnapshot().phase).toBe("running");

    fake.advance(700);
    engine.tick();
    expect(engine.getSnapshot().currentWord).toBe("One");

    fake.advance(100);
    engine.tick();
    expect(engine.getSnapshot().currentWord).toBe("two");
    expect(engine.getSnapshot().elapsedActiveMs).toBe(2000);

    engine.destroy();
  });

  it("supports restart cleanly", () => {
    const fake = createFakeClock(0);
    const engine = new ProgressiveSpeedEngine(
      {
        sentence: "Alpha beta",
        initialDurationMs: 1000,
        reductionMs: 100,
        minDurationMs: 500,
        maxRounds: 5,
        difficulty: "INTERMEDIATE",
        roundTransitionMs: 0,
        autoPauseOnHidden: false,
      },
      {},
      fake.clock
    );

    engine.start();
    fake.advance(2000);
    engine.tick();
    expect(engine.getSnapshot().currentRound).toBe(2);

    engine.restart();
    expect(engine.getSnapshot().currentRound).toBe(1);
    expect(engine.getSnapshot().currentWordIndex).toBe(0);
    expect(engine.getSnapshot().completedRounds).toBe(0);

    engine.destroy();
  });

  it("chunks sentences naturally by phrase size and exposes nextWord preview", () => {
    const chunks = chunkSentence(
      "Actually, I want to improve my English speaking skills.",
      2
    );
    expect(chunks[0]).toBe("Actually,");
    expect(chunks.length).toBeLessThan(9);

    const fake = createFakeClock(0);
    const engine = new ProgressiveSpeedEngine(
      {
        sentence: "Speak clearly every single day.",
        initialDurationMs: 1000,
        reductionMs: 200,
        minDurationMs: 200,
        maxRounds: 5,
        difficulty: "INTERMEDIATE",
        chunkSize: 2,
        autoPauseOnHidden: false,
      },
      {},
      fake.clock
    );
    engine.start();
    expect(engine.getSnapshot().currentWord).toBe("Speak clearly");
    expect(engine.getSnapshot().nextWord).toBe("every single day.");
    engine.destroy();
  });

  it("splits pasted paragraphs into sentences and applies progressive blind masking", () => {
    const sentences = splitParagraphIntoSentences(
      "Good morning everyone. Today I want to share three lessons! Are you ready?"
    );
    expect(sentences).toEqual([
      "Good morning everyone.",
      "Today I want to share three lessons!",
      "Are you ready?",
    ]);

    expect(maskTokenForRound("skills.", 1, 2, true).isMasked).toBe(false);
    expect(maskTokenForRound("skills.", 1, 3, true)).toEqual({
      display: "____.",
      isMasked: true,
      maskRatio: 0.34,
    });
    expect(maskTokenForRound("English", 0, 7, true)).toEqual({
      display: "____",
      isMasked: true,
      maskRatio: 1,
    });
  });
});
