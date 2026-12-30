"use client";

import { Copy, Loader2 } from "lucide-react";
import { useState } from "react";

import { fetchItemCopyText } from "@/components/items/item-copy-text";
import { copyToClipboard } from "@/components/shared/copy-to-clipboard";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CopyItemButtonProps {
  itemId: string;
  title: string;
  className?: string;
}

// Copies an item from its card, without opening the drawer.
export function CopyItemButton({ itemId, title, className }: CopyItemButtonProps) {
  const [isCopying, setIsCopying] = useState(false);

  async function handleCopy() {
    setIsCopying(true);
    // Not awaited first: Safari only allows copying that starts during the click.
    await copyToClipboard(fetchItemCopyText(itemId));
    setIsCopying(false);
  }

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={`Copy ${title}`}
      title="Copy"
      disabled={isCopying}
      // Keeps keyboard focus on the button while the text loads.
      focusableWhenDisabled
      onClick={handleCopy}
      className={cn("text-muted-foreground", className)}
    >
      {isCopying ? <Loader2 className="animate-spin" /> : <Copy />}
    </Button>
  );
}
