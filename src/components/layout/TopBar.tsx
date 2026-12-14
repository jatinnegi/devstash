import { FolderPlus, Plus, Search } from "lucide-react";

import { SidebarToggle } from "@/components/layout/SidebarToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd, KbdGroup } from "@/components/ui/kbd";

export function TopBar() {
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
      <SidebarToggle />

      <div className="relative w-full max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search items..."
          aria-label="Search items"
          className="h-9 pl-8 sm:pr-14"
        />
        <KbdGroup className="absolute top-1/2 right-2 hidden -translate-y-1/2 sm:inline-flex">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Button variant="outline" size="lg" aria-label="New Collection">
          <FolderPlus />
          <span className="hidden lg:inline">New Collection</span>
        </Button>
        <Button size="lg" aria-label="New Item">
          <Plus />
          <span className="hidden sm:inline">New Item</span>
        </Button>
      </div>
    </header>
  );
}
