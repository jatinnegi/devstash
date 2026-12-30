import { Star } from "lucide-react";
import Link from "next/link";

import { NewCollectionDialog } from "@/components/collections/NewCollectionDialog";
import { NewItemDialog } from "@/components/items/NewItemDialog";
import { SidebarToggle } from "@/components/layout/SidebarToggle";
import { SearchBar } from "@/components/search/SearchBar";
import { buttonVariants } from "@/components/ui/button";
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
        <Link
          href="/favorites"
          aria-label="Favorites"
          title="Favorites"
          className={buttonVariants({ variant: "ghost", size: "icon-lg" })}
        >
          <Star />
        </Link>
        <NewCollectionDialog />
        <NewItemDialog />
      </div>
    </header>
  );
}
