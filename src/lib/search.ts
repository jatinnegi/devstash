import { getFuzzyMatch, type FuzzyMatch } from "@/lib/fuzzy-match";
import { getItemTypeLabel } from "@/lib/item-types";
import type { CollectionOption } from "@/types/collections";
import type { HighlightSegment, ItemHighlights, SearchItem } from "@/types/search";

// Below this, the letters are only scattered across the text.
const MIN_FUZZY_SCORE = 0.01;

// A match in the title ranks above the same match in a tag or the type.
const TAG_WEIGHT = 0.9;
const TYPE_WEIGHT = 0.8;
// About the score of a match in the middle of a title word, so clear title matches come first.
const CONTENT_SCORE = 0.15;

// A match further into the content preview is moved to the front, or the row would cut it off.
const MAX_TEXT_BEFORE_MATCH = 20;

const NO_MATCH: FuzzyMatch = { score: 0, indices: [] };

function splitQuery(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

function matchText(text: string, word: string, weight = 1): FuzzyMatch {
  const { score, indices } = getFuzzyMatch(text, word);
  return score >= MIN_FUZZY_SCORE ? { score: score * weight, indices } : NO_MATCH;
}

// Not fuzzy: a longer text contains the letters of almost any word.
function matchContent(content: string, word: string): FuzzyMatch {
  const text = content.toLowerCase();
  const indices: number[] = [];
  for (let start = text.indexOf(word); start !== -1; start = text.indexOf(word, start + word.length)) {
    indices.push(...Array.from(word, (_letter, offset) => start + offset));
  }
  return indices.length > 0 ? { score: CONTENT_SCORE, indices } : NO_MATCH;
}

function matchItem({ title, tags, itemType, contentPreview }: SearchItem, word: string) {
  const matches = {
    title: matchText(title, word),
    tags: tags.map((tag) => matchText(tag, word, TAG_WEIGHT)),
    // The slug is the plural, so "snippet" and "snippets" both match.
    type: matchText(itemType.slug, word, TYPE_WEIGHT),
    content: contentPreview ? matchContent(contentPreview, word) : NO_MATCH,
  };
  const all = [matches.title, ...matches.tags, matches.type, matches.content];
  return { ...matches, score: Math.max(...all.map((match) => match.score)) };
}

// The entries that match every word of the query, best match first. Entries with the same score
// keep their order, and an empty query returns all of them.
function search<T>(entries: T[], query: string, getScore: (entry: T, word: string) => number): T[] {
  const words = splitQuery(query);
  if (words.length === 0) {
    return entries;
  }

  return entries
    .map((entry) => ({ entry, scores: words.map((word) => getScore(entry, word)) }))
    .filter(({ scores }) => scores.every((score) => score > 0))
    .map(({ entry, scores }) => ({ entry, total: scores.reduce((sum, score) => sum + score, 0) }))
    .sort((a, b) => b.total - a.total)
    .map(({ entry }) => entry);
}

export function searchItems(items: SearchItem[], query: string): SearchItem[] {
  return search(items, query, (item, word) => matchItem(item, word).score);
}

export function searchCollections(
  collections: CollectionOption[],
  query: string,
): CollectionOption[] {
  return search(collections, query, ({ name }, word) => matchText(name, word).score);
}

// Splits the text into parts that did and didn't match.
function toSegments(text: string, indices: number[]): HighlightSegment[] {
  const matched = new Set(indices);
  const segments: HighlightSegment[] = [];
  for (let index = 0; index < text.length; index++) {
    const isMatch = matched.has(index);
    const last = segments.at(-1);
    if (last?.isMatch === isMatch) {
      last.text += text[index];
    } else {
      segments.push({ text: text[index], isMatch });
    }
  }
  return segments;
}

function toPreviewSegments(preview: string, indices: number[]): HighlightSegment[] {
  const firstMatch = Math.min(...indices);
  if (indices.length === 0 || firstMatch <= MAX_TEXT_BEFORE_MATCH) {
    return toSegments(preview, indices);
  }

  // Starts with a whole word if there is one before the match.
  const earliestStart = firstMatch - MAX_TEXT_BEFORE_MATCH;
  const space = preview.indexOf(" ", earliestStart);
  const start = space !== -1 && space < firstMatch ? space + 1 : earliestStart;
  const excerpt = toSegments(
    preview.slice(start),
    indices.map((index) => index - start),
  );
  return [{ text: "…", isMatch: false }, ...excerpt];
}

// Shows why `searchItems` found the item. Each word is highlighted where it matched best, and
// wherever else it appears as typed.
export function getItemHighlights(item: SearchItem, query: string): ItemHighlights {
  const { title, tags, itemType, contentPreview } = item;
  const matches = splitQuery(query).map((word) => ({ word, ...matchItem(item, word) }));

  type WordMatch = (typeof matches)[number];
  const getIndices = (text: string, getMatch: (match: WordMatch) => FuzzyMatch) =>
    matches.flatMap((wordMatch) => {
      const { score, indices } = getMatch(wordMatch);
      const isBest = score > 0 && score === wordMatch.score;
      return isBest || text.toLowerCase().includes(wordMatch.word) ? indices : [];
    });

  return {
    title: toSegments(title, getIndices(title, (match) => match.title)),
    type: toSegments(
      getItemTypeLabel(itemType.name),
      getIndices(itemType.slug, (match) => match.type),
    ),
    matchedTags: tags
      .map((tag, index) => ({ tag, indices: getIndices(tag, (match) => match.tags[index]) }))
      .filter(({ indices }) => indices.length > 0)
      .map(({ tag, indices }) => toSegments(tag, indices)),
    contentPreview:
      contentPreview === null
        ? null
        : toPreviewSegments(contentPreview, getIndices(contentPreview, (match) => match.content)),
  };
}

export function getCollectionHighlights(name: string, query: string): HighlightSegment[] {
  return toSegments(
    name,
    splitQuery(query).flatMap((word) => matchText(name, word).indices),
  );
}
