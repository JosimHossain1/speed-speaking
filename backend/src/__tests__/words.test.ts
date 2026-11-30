import { describe, expect, it } from "bun:test";
import { countWords, tokenizeSentence } from "../utils/words";

describe("tokenizeSentence", () => {
  it("splits standard English sentences while preserving punctuation", () => {
    const words = tokenizeSentence(
      "I want to improve my English speaking skills."
    );
    expect(words).toEqual([
      "I",
      "want",
      "to",
      "improve",
      "my",
      "English",
      "speaking",
      "skills.",
    ]);
    expect(countWords("I want to improve my English speaking skills.")).toBe(8);
  });

  it("handles multiple spaces, contractions, hyphens, and commas", () => {
    const words = tokenizeSentence(
      "  Whenever it's   fast-paced, stay calm, clear, and steady!  "
    );
    expect(words).toEqual([
      "Whenever",
      "it's",
      "fast-paced,",
      "stay",
      "calm,",
      "clear,",
      "and",
      "steady!",
    ]);
  });

  it("returns empty array for blank input", () => {
    expect(tokenizeSentence("   ")).toEqual([]);
    expect(countWords("")).toBe(0);
  });
});
