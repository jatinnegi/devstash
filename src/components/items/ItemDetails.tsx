import { Tag } from "lucide-react";

import { DetailSection } from "@/components/items/DetailSection";
import { ItemMetadata } from "@/components/items/ItemMetadata";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SheetDescription } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { ItemDetail } from "@/types/items";

export function ItemDetails({ item }: { item: ItemDetail }) {
  return (
    <div className="flex flex-col gap-6">
      {item.description && (
        <DetailSection title="Description">
          <SheetDescription className="text-foreground">{item.description}</SheetDescription>
        </DetailSection>
      )}
      {item.url && (
        <DetailSection title="URL">
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all underline underline-offset-4 hover:text-muted-foreground"
          >
            {item.url}
          </a>
        </DetailSection>
      )}
      {item.fileName && (
        <DetailSection title="File">
          <p className="break-all">{item.fileName}</p>
        </DetailSection>
      )}
      {item.content && (
        <DetailSection title="Content">
          <pre
            className={cn(
              "overflow-x-auto rounded-lg border bg-muted/50 p-4 font-mono text-xs leading-relaxed",
              // Code keeps its lines and scrolls sideways; prose wraps.
              !item.language && "break-words whitespace-pre-wrap",
            )}
          >
            {item.content}
          </pre>
        </DetailSection>
      )}

      <Separator />

      {item.tags.length > 0 && (
        <DetailSection title="Tags" icon={Tag}>
          <div className="flex flex-wrap gap-1.5">
            {item.tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </div>
        </DetailSection>
      )}
      <ItemMetadata item={item} />
    </div>
  );
}
