import type { ItemTypeDetails } from "@/types/items";

// An item as the command palette knows it.
export interface SearchItem {
  id: string;
  title: string;
  tags: string[];
  itemType: ItemTypeDetails;
  // Null for items without text, and when the user's plan doesn't include content search.
  contentPreview: string | null;
}

export interface HighlightSegment {
  text: string;
  isMatch: boolean;
}

export interface ItemHighlights {
  title: HighlightSegment[];
  type: HighlightSegment[];
  // Only the tags that matched.
  matchedTags: HighlightSegment[][];
  contentPreview: HighlightSegment[] | null;
}
