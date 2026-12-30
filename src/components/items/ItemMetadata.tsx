import { Calendar } from "lucide-react";

import { DetailSection } from "@/components/items/DetailSection";
import type { ItemDetail } from "@/types/items";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

// Dates: display only, both when viewing and editing an item.
export function ItemMetadata({ item }: { item: ItemDetail }) {
  return (
    <DetailSection title="Details" icon={Calendar}>
      <dl className="flex flex-col gap-1.5">
        <DateRow label="Created" value={item.createdAt} />
        <DateRow label="Updated" value={item.updatedAt} />
      </dl>
    </DetailSection>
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
