import type { HighlightSegment } from "@/types/search";

interface HighlightedTextProps {
  segments: HighlightSegment[];
}

// Shows the parts of a search result that matched in bold.
export function HighlightedText({ segments }: HighlightedTextProps) {
  return segments.map(({ text, isMatch }, index) =>
    isMatch ? (
      <mark key={index} className="bg-transparent font-bold text-foreground">
        {text}
      </mark>
    ) : (
      text
    ),
  );
}
