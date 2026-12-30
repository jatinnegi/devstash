import { FolderOpen, Tag } from "lucide-react";

import { CodeEditor } from "@/components/editor/CodeEditor";
import { MarkdownEditor } from "@/components/editor/MarkdownEditor";
import { DetailSection } from "@/components/items/DetailSection";
import { FileInfo } from "@/components/items/FileInfo";
import { ImagePreview } from "@/components/items/ImagePreview";
import { getItemFileUrl } from "@/components/items/item-file-url";
import { ItemMetadata } from "@/components/items/ItemMetadata";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SheetDescription } from "@/components/ui/sheet";
import { getItemTypeFields } from "@/lib/item-types";
import type { ItemDetail } from "@/types/items";

export function ItemDetails({ item }: { item: ItemDetail }) {
  const isCode = getItemTypeFields({
    contentType: item.contentType,
    typeName: item.itemType.name,
  }).language;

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
          {item.itemType.name === "image" && (
            <ImagePreview src={getItemFileUrl(item.id)} alt={item.title} />
          )}
          <FileInfo name={item.fileName} size={item.fileSize} />
        </DetailSection>
      )}
      {item.content && (
        <DetailSection title="Content">
          {isCode ? (
            <CodeEditor label="Content" value={item.content} language={item.language} />
          ) : (
            <MarkdownEditor label="Content" value={item.content} />
          )}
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
      {item.collections.length > 0 && (
        <DetailSection title="Collections" icon={FolderOpen}>
          <div className="flex flex-wrap gap-1.5">
            {item.collections.map((collection) => (
              <Badge key={collection.id} variant="outline" className="max-w-full">
                <span className="truncate">{collection.name}</span>
              </Badge>
            ))}
          </div>
        </DetailSection>
      )}
      <ItemMetadata item={item} />
    </div>
  );
}
