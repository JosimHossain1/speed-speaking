import { describe, expect, it, mock } from "bun:test";
import {
  ProgressiveSpeedEngine,
  SPEED_PROFILES,
  calculatePlannedRounds,
  calculateRoundDuration,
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
    set(ms: number) {
      current = ms;
    },
  };
}

describe("Speed profiles & calculations", () => {
  it("defines exact Beginner, Intermediate, and Advanced profiles", () => {
    expect(SPEED_PROFILES.BEGINNER.initialDurationMs).toBe(2500);
    expect(SPEED_PROFILES.BEGINNER.reductionMs).toBe(100);

    expect(SPEED_PROFILES.INTERMEDIATE.initialDurationMs).toBe(2000);
    expect(SPEED_PROFILES.INTERMEDIATE.reductionMs).toBe(50);

    expect(SPEED_PROFILES.ADVANCED.initialDurationMs).toBe(2000);
    expect(SPEED_PROFILES.ADVANCED.reductionMs).toBe(10);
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

  it("never computes an interval lower than minDurationMs or negative", () => {
    expect(calculateRoundDuration(1, 2000, 100, 500)).toBe(2000);
    expect(calculateRoundDuration(2, 2000, 100, 500)).toBe(1900);
    expect(calculateRoundDuration(16, 2000, 100, 500)).toBe(500);
    expect(calculateRoundDuration(50, 2000, 100, 500)).toBe(500);
    expect(calculateRoundDuration(99, 500, 300, 0)).toBe(100);
  });

  it("calculates planned rounds stopping at minDurationMs or maxRounds", () => {
    expect(
      calculatePlannedRounds({
        initialDurationMs: 2000,
        reductionMs: 100,
        minDurationMs: 1700,
        maxRounds: 20,
      })
    ).toBe(4); // 2000, 1900, 1800, 1700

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
  it("progresses word-by-word and reduces interval each round without drift", () => {
    const fake = createFakeClock(1000);
    let finalSummary: SessionSummary | null = null;
    const roundCompleted = mock(() => {});

    const engine = new ProgressiveSpeedEngine(
      {
        sentence: "Speak clearly now.",
        initialDurationMs: 2000,
        reductionMs: 100,
        minDurationMs: 1800,
        maxRounds: 10,
        difficulty: "INTERMEDIATE",
        roundTransitionMs: 1000,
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

    // Advance with irregular frame jitter; anchor timestamp prevents drift
    fake.advance(1999);
    engine.tick();
    expect(engine.getSnapshot().currentWord).toBe("Speak");

    fake.advance(1); // Exact 2000ms mark
    engine.tick();
    expect(engine.getSnapshot().currentWord).toBe("clearly");
    expect(engine.getSnapshot().currentWordIndex).toBe(1);

    fake.advance(2000); // 4000ms mark
    engine.tick();
    expect(engine.getSnapshot().currentWord).toBe("now.");

    fake.advance(2000); // 6000ms mark -> round 1 complete, enters transition
    engine.tick();
    expect(roundCompleted).toHaveBeenCalledTimes(1);
    expect(engine.getSnapshot().phase).toBe("round_transition");
    expect(engine.getSnapshot().nextRound).toBe(2);
    expect(engine.getSnapshot().nextRoundDurationMs).toBe(1900);

    // Finish round transition (1000ms) -> starts round 2 at 1900ms
    fake.advance(1000);
    engine.tick();
    expect(engine.getSnapshot().phase).toBe("running");
    expect(engine.getSnapshot().currentRound).toBe(2);
    expect(engine.getSnapshot().currentWordDurationMs).toBe(1900);
    expect(engine.getSnapshot().currentWord).toBe("Speak");

    // Complete round 2 (3 * 1900 = 5700ms)
    fake.advance(5700);
    engine.tick();
    expect(engine.getSnapshot().phase).toBe("round_transition");

    // Start round 3 at 1800ms (minDurationMs)
    fake.advance(1000);
    engine.tick();
    expect(engine.getSnapshot().currentRound).toBe(3);
    expect(engine.getSnapshot().currentWordDurationMs).toBe(1800);

    // Complete round 3 (3 * 1800 = 5400ms) -> session completes
    fake.advance(5400);
    engine.tick();
    expect(engine.getSnapshot().phase).toBe("completed");
    expect(finalSummary).not.toBeNull();
    expect(finalSummary!.completedRounds).toBe(3);
    expect(finalSummary!.fastestIntervalMs).toBe(1800);
    expect(finalSummary!.totalWordsDisplayed).toBe(9);
    expect(finalSummary!.status).toBe("COMPLETED");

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

    // Wait 10 seconds while paused
    fake.advance(10000);
    expect(engine.getSnapshot().elapsedActiveMs).toBe(1200);

    engine.resume();
    expect(engine.getSnapshot().phase).toBe("running");

    // 700ms after resume -> still on word 1 (1200 + 700 = 1900ms < 2000ms)
    fake.advance(700);
    engine.tick();
    expect(engine.getSnapshot().currentWord).toBe("One");

    // +100ms -> exact 2000ms active time -> advances to word 2
    fake.advance(100);
    engine.tick();
    expect(engine.getSnapshot().currentWord).toBe("two");
    expect(engine.getSnapshot().elapsedActiveMs).toBe(2000);

    engine.destroy();
  });

  it("supports restart and early stop cleanly", () => {
    const fake = createFakeClock(0);
    const onEnd = mock(() => {});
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
      { onSessionEnd: onEnd },
      fake.clock
    );

    engine.start();
    fake.advance(2000); // Finish round 1
    engine.tick();
    expect(engine.getSnapshot().currentRound).toBe(2);

    engine.restart();
    expect(engine.getSnapshot().currentRound).toBe(1);
    expect(engine.getSnapshot().currentWordIndex).toBe(0);
    expect(engine.getSnapshot().completedRounds).toBe(0);

    fake.advance(2000); // Complete round 1 after restart
    engine.tick();
    fake.advance(200);
    engine.tick();

    const summary = engine.stop();
    expect(summary.status).toBe("ABANDONED");
    expect(summary.completedRounds).toBe(1);
    expect(summary.fastestIntervalMs).toBe(1000);
    expect(onEnd).toHaveBeenCalledTimes(1);

    engine.destroy();
  });
});
