export interface FuzzyMatch {
  // From 0 (no match) to 1.
  score: number;
  // Positions in the text of the letters that matched.
  indices: number[];
}

// The best way to match the rest of the word from some position in the text.
interface Step {
  score: number;
  index: number | null;
  next: Step | null;
}

const WORD_START_SCORE = 0.9;
// After punctuation, such as the "u" in "shadcn/ui".
const PART_START_SCORE = 0.8;
const MID_WORD_SCORE = 0.17;
// Two swapped letters, or a letter typed twice.
const TYPO_SCORE = 0.1;
const SKIPPED_LETTER_SCORE = 0.999;
const TEXT_LEFT_OVER_SCORE = 0.99;

const PUNCTUATION = /[\\/_+.#"@[({&]/;

// Spaces and hyphens count as the same character.
function normalize(text: string): string {
  return text.toLowerCase().replace(/[\s-]/g, " ");
}

// What it costs to continue at `index` instead of right after the previous matched letter.
function getJumpScore(text: string, from: number, index: number): number {
  if (index === from) {
    return 1;
  }
  const previous = text[index - 1];
  const countSkipped = (isSeparator: (letter: string) => boolean) =>
    from > 0 ? [...text.slice(from, index - 1)].filter(isSeparator).length : 0;

  if (PUNCTUATION.test(previous)) {
    const skipped = countSkipped((letter) => PUNCTUATION.test(letter));
    return PART_START_SCORE * SKIPPED_LETTER_SCORE ** skipped;
  }
  if (previous === " ") {
    return WORD_START_SCORE * SKIPPED_LETTER_SCORE ** countSkipped((letter) => letter === " ");
  }
  return MID_WORD_SCORE * SKIPPED_LETTER_SCORE ** (from > 0 ? index - from : 0);
}

// Finds the letters of a word in this order in the text, with small typos. Scores like the
// built-in filter of `cmdk`, which doesn't tell which letters matched.
export function getFuzzyMatch(text: string, word: string): FuzzyMatch {
  const haystack = normalize(text);
  const needle = normalize(word);
  const steps = new Map<string, Step>();

  function findBest(from: number, position: number): Step {
    if (position === needle.length) {
      return { score: from === haystack.length ? 1 : TEXT_LEFT_OVER_SCORE, index: null, next: null };
    }
    const key = `${from},${position}`;
    const known = steps.get(key);
    if (known) {
      return known;
    }

    const letter = needle[position];
    const nextLetter = needle[position + 1];
    let best: Step = { score: 0, index: null, next: null };

    for (
      let index = haystack.indexOf(letter, from);
      index !== -1;
      index = haystack.indexOf(letter, index + 1)
    ) {
      const next = findBest(index + 1, position + 1);
      const score = next.score * getJumpScore(haystack, from, index);
      if (score > best.score) {
        best = { score, index, next };
      }

      const isTypedTwice = nextLetter === letter && haystack[index - 1] !== letter;
      const isSwapped = nextLetter !== undefined && haystack[index - 1] === nextLetter;
      if (isTypedTwice || (isSwapped && score < TYPO_SCORE)) {
        const afterTypo = findBest(index + 1, position + 2);
        const typoScore = afterTypo.score * TYPO_SCORE;
        if (typoScore > best.score) {
          // Swapped letters don't count as matched, because they are in the wrong place.
          best = { score: typoScore, index: isTypedTwice ? index : null, next: afterTypo };
        }
      }
    }

    steps.set(key, best);
    return best;
  }

  const first = findBest(0, 0);
  const indices: number[] = [];
  for (let step: Step | null = first; step; step = step.next) {
    if (step.index !== null) {
      indices.push(step.index);
    }
  }
  return { score: first.score, indices };
}
