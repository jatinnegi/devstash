"use client";

import { Suspense, useRef, useState } from "react";

import { SearchMessage, SearchResults } from "@/components/search/SearchResults";
import { Command, CommandInput, CommandList } from "@/components/ui/command";
import { DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { SearchItem } from "@/types/search";

interface SearchPaletteProps {
  itemsPromise: Promise<SearchItem[] | null>;
  onClose: () => void;
}

export function SearchPalette(props: SearchPaletteProps) {
  return (
    <DialogContent
      showCloseButton={false}
      className="top-[15%] translate-y-0 overflow-hidden p-0 sm:max-w-xl"
    >
      <DialogTitle className="sr-only">Search items and collections</DialogTitle>
      <PaletteContent {...props} />
    </DialogContent>
  );
}

// Only mounted while the palette is open, so it always opens with an empty query.
function PaletteContent({ itemsPromise, onClose }: SearchPaletteProps) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  function handleQueryChange(newQuery: string) {
    setQuery(newQuery);
    // `cmdk` then selects the first result. Otherwise it first scrolls to the result that was
    // selected before, which can now be far down the list.
    setSelected("");
    listRef.current?.scrollTo({ top: 0 });
  }

  return (
    // `searchItems` does the filtering. The Vim shortcuts include Ctrl+K, which closes the palette.
    <Command
      label="Search items and collections"
      shouldFilter={false}
      vimBindings={false}
      value={selected}
      onValueChange={setSelected}
    >
      <CommandInput
        value={query}
        onValueChange={handleQueryChange}
        placeholder="Search items and collections..."
      />
      <CommandList ref={listRef} className="max-h-[min(24rem,60vh)]">
        <Suspense fallback={<SearchMessage>Loading...</SearchMessage>}>
          <SearchResults itemsPromise={itemsPromise} query={query} onClose={onClose} />
        </Suspense>
      </CommandList>
    </Command>
  );
}
