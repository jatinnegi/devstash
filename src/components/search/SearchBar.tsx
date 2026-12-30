"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";

import { SearchPalette } from "@/components/search/SearchPalette";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import type { SearchItem } from "@/types/search";

// Dialogs with a form or a question. Opening a result from there would discard what was typed.
const BLOCKING_DIALOG_SELECTOR = '[role="dialog"] form, [role="alertdialog"]';

// Cmd+K on Apple devices, where Ctrl+K deletes text up to the end of the line; else Ctrl+K.
function isSearchShortcut(event: KeyboardEvent): boolean {
  const isApple = /Mac|iPhone|iPad/.test(navigator.platform);
  const hasModifier = isApple
    ? event.metaKey && !event.ctrlKey
    : event.ctrlKey && !event.metaKey;
  return hasModifier && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "k";
}

interface SearchBarProps {
  itemsPromise: Promise<SearchItem[] | null>;
}

// Looks like a search input, but opens the command palette.
export function SearchBar({ itemsPromise }: SearchBarProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!isSearchShortcut(event) || document.querySelector(BLOCKING_DIALOG_SELECTOR)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) {
        setOpen((prev) => !prev);
      }
    }

    // While capturing, because the code editor uses Cmd+K itself and would keep it.
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        aria-label="Search items and collections"
        aria-keyshortcuts="Meta+K Control+K"
        className="flex h-9 w-full max-w-md min-w-0 items-center gap-2 rounded-lg border border-input bg-transparent px-2.5 text-base text-muted-foreground transition-colors outline-none hover:bg-muted/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
      >
        <Search className="size-4 shrink-0" />
        <span className="truncate">Search items...</span>
        <KbdGroup className="ml-auto hidden sm:inline-flex">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </DialogTrigger>
      <SearchPalette itemsPromise={itemsPromise} onClose={() => setOpen(false)} />
    </Dialog>
  );
}
