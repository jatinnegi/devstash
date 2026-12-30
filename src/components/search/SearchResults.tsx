"use client";

import { Folder } from "lucide-react";
import { useRouter } from "next/navigation";
import { use } from "react";

import { useCollectionOptions } from "@/components/collections/CollectionOptionsProvider";
import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import { HighlightedText } from "@/components/search/HighlightedText";
import { TypeIcon } from "@/components/shared/TypeIcon";
import { CommandGroup, CommandItem, CommandShortcut } from "@/components/ui/command";
import {
  getCollectionHighlights,
  getItemHighlights,
  searchCollections,
  searchItems,
} from "@/lib/search";
import type { SearchItem } from "@/types/search";

// Per group. Keeps typing fast with many items; a longer query brings up the rest.
const MAX_RESULTS = 50;
// Before anything is typed, few enough to see both groups.
const MAX_SUGGESTIONS = 5;

interface SearchResultsProps {
  itemsPromise: Promise<SearchItem[] | null>;
  query: string;
  onClose: () => void;
}

// Suspends until the items and collections have loaded.
export function SearchResults({ itemsPromise, query, onClose }: SearchResultsProps) {
  const router = useRouter();
  const { openItem } = useItemDrawer();
  const allItems = use(itemsPromise);
  const allCollections = useCollectionOptions();

  if (!allItems || !allCollections) {
    return <SearchMessage>Search couldn&apos;t be loaded. Reload the page to try again.</SearchMessage>;
  }

  const limit = query.trim() ? MAX_RESULTS : MAX_SUGGESTIONS;
  const items = searchItems(allItems, query).slice(0, limit);
  const collections = searchCollections(allCollections, query).slice(0, limit);

  if (items.length === 0 && collections.length === 0) {
    return <SearchMessage>No results found.</SearchMessage>;
  }

  return (
    <>
      {items.length > 0 && (
        <CommandGroup heading="Items">
          {items.map((item) => (
            <ItemResult
              key={item.id}
              item={item}
              query={query}
              onSelect={() => {
                onClose();
                openItem(item.id);
              }}
            />
          ))}
        </CommandGroup>
      )}
      {collections.length > 0 && (
        <CommandGroup heading="Collections">
          {collections.map(({ id, name, itemCount }) => (
            <CommandItem
              key={id}
              value={`collection-${id}`}
              onSelect={() => {
                onClose();
                router.push(`/collections/${id}`);
              }}
            >
              <Folder className="text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate">
                <HighlightedText segments={getCollectionHighlights(name, query)} />
              </span>
              <CommandShortcut className="tracking-normal">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
    </>
  );
}

interface ItemResultProps {
  item: SearchItem;
  query: string;
  onSelect: () => void;
}

function ItemResult({ item, query, onSelect }: ItemResultProps) {
  const { title, type, matchedTags, contentPreview } = getItemHighlights(item, query);

  return (
    <CommandItem value={`item-${item.id}`} onSelect={onSelect}>
      <TypeIcon icon={item.itemType.icon} color={item.itemType.color} />
      <div className="min-w-0 flex-1">
        <div className="truncate">
          <HighlightedText segments={title} />
        </div>
        {(matchedTags.length > 0 || contentPreview) && (
          <div className="truncate text-xs text-muted-foreground">
            {matchedTags.map((segments, index) => (
              <span key={index} className="mr-2">
                #<HighlightedText segments={segments} />
              </span>
            ))}
            {contentPreview && <HighlightedText segments={contentPreview} />}
          </div>
        )}
      </div>
      <CommandShortcut className="tracking-normal">
        <HighlightedText segments={type} />
      </CommandShortcut>
    </CommandItem>
  );
}

export function SearchMessage({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="px-4 py-6 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}
