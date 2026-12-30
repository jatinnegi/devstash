import { describe, expect, it } from "vitest";

import { getFuzzyMatch } from "@/lib/fuzzy-match";

// The text with the matched letters in brackets.
function mark(text: string, word: string): string {
  const { indices } = getFuzzyMatch(text, word);
  return [...text]
    .map((letter, index) => (indices.includes(index) ? `[${letter}]` : letter))
    .join("")
    .replaceAll("][", "");
}

describe("getFuzzyMatch", () => {
  it.each([
    ["a whole word in any case", "AI Workflows", "workflows", "AI [Workflows]"],
    ["part of a word", "useAuth Hook", "auth", "use[Auth] Hook"],
    ["missing letters", "Docker Compose", "dckr", "[D]o[ck]e[r] Compose"],
    ["the first letters of words", "Docker Compose Setup", "dcs", "[D]ocker [C]ompose [S]etup"],
    ["swapped letters, which aren't marked", "AI Workflows", "workfolws", "AI [Workf]lo[ws]"],
    ["a letter typed twice", "DevOps", "devvops", "[DevOps]"],
    ["a hyphen instead of a space", "Code review", "code-review", "[Code review]"],
  ])("matches %s", (_name, text, word, expected) => {
    expect(getFuzzyMatch(text, word).score).toBeGreaterThan(0);
    expect(mark(text, word)).toBe(expected);
  });

  it("scores 0 without any positions when a letter is missing from the text", () => {
    expect(getFuzzyMatch("DevOps", "devz")).toEqual({ score: 0, indices: [] });
  });

  it("scores a word start above the middle of a word, and that above a typo", () => {
    const wordStart = getFuzzyMatch("AI Workflows", "work").score;
    const midWord = getFuzzyMatch("AI Workflows", "flows").score;
    const typo = getFuzzyMatch("AI Workflows", "wrokflows").score;

    expect(wordStart).toBeGreaterThan(midWord);
    expect(midWord).toBeGreaterThan(typo);
  });
});
