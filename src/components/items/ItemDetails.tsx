import { Calendar, FolderOpen, type LucideIcon, Tag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SheetDescription } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { ItemDetail } from "@/types/items";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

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
      {item.collections.length > 0 && (
        <DetailSection title="Collections" icon={FolderOpen}>
          <div className="flex flex-wrap gap-1.5">
            {item.collections.map((collection) => (
              <Badge key={collection.id} variant="outline">
                {collection.name}
              </Badge>
            ))}
          </div>
        </DetailSection>
      )}
      <DetailSection title="Details" icon={Calendar}>
        <dl className="flex flex-col gap-1.5">
          <DateRow label="Created" value={item.createdAt} />
          <DateRow label="Updated" value={item.updatedAt} />
        </dl>
      </DetailSection>
    </div>
  );
}

interface DetailSectionProps {
  title: string;
  icon?: LucideIcon;
  children: React.ReactNode;
}

function DetailSection({ title, icon: Icon, children }: DetailSectionProps) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {Icon && <Icon className="size-3.5" />}
        {title}
      </h3>
      {children}
    </section>
  );
}

function DateRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>
        <time dateTime={value}>{DATE_FORMAT.format(new Date(value))}</time>
      </dd>
    </div>
  );
}
