import { NewCollectionDialog } from "@/components/collections/NewCollectionDialog";
import { NewItemDialog } from "@/components/items/NewItemDialog";
import { SidebarToggle } from "@/components/layout/SidebarToggle";
import { SearchBar } from "@/components/search/SearchBar";
import type { SearchItem } from "@/types/search";

interface TopBarProps {
  searchItemsPromise: Promise<SearchItem[] | null>;
}

export function TopBar({ searchItemsPromise }: TopBarProps) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
      <SidebarToggle />

      <SearchBar itemsPromise={searchItemsPromise} />

      <div className="ml-auto flex items-center gap-2">
        <NewCollectionDialog />
        <NewItemDialog />
      </div>
    </header>
  );
}
