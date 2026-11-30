/**
 * Split a sentence into displayable word tokens while preserving natural
 * punctuation attached to words (commas, periods, apostrophes, hyphens, etc.).
 */
export function tokenizeSentence(text: string): string[] {
  return text
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .filter((token) => token.length > 0);
}

export function countWords(text: string): number {
  return tokenizeSentence(text).length;
}
