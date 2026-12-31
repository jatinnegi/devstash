import { Plus, Search } from "lucide-react";

import { ItemTypeIcon, type SystemItemTypeName } from "@/components/marketing/ItemTypeIcon";
import { AppLogo } from "@/components/shared/AppLogo";
import { Badge } from "@/components/ui/badge";
import { getItemTypeClasses, getItemTypeLabel, SORTED_SYSTEM_ITEM_TYPES } from "@/lib/item-types";
import { cn } from "@/lib/utils";

const ITEM_COUNTS: Record<SystemItemTypeName, number> = {
  snippet: 24,
  prompt: 18,
  command: 15,
  note: 12,
  file: 5,
  image: 3,
  link: 8,
};

interface PreviewItem {
  type: SystemItemTypeName;
  title: string;
  description: string;
  tags: string[];
}

const PREVIEW_ITEMS: PreviewItem[] = [
  {
    type: "snippet",
    title: "useDebounce hook",
    description: "Wait until typing stops",
    tags: ["react", "hooks"],
  },
  {
    type: "prompt",
    title: "Code review",
    description: "Bugs first, style last",
    tags: ["review", "system"],
  },
  {
    type: "command",
    title: "Docker cleanup",
    description: "Free up disk space",
    tags: ["docker", "devops"],
  },
  {
    type: "note",
    title: "Index basics",
    description: "When Postgres uses one",
    tags: ["postgres", "sql"],
  },
  {
    type: "link",
    title: "Tailwind docs",
    description: "tailwindcss.com/docs",
    tags: ["css", "docs"],
  },
  {
    type: "image",
    title: "System diagram",
    description: "architecture.png",
    tags: ["design", "api"],
  },
];

// A picture of the dashboard, nothing in it can be used. On phones the sidebar is an icon rail.
export function DashboardPreview() {
  return (
    <div
      role="img"
      aria-label="The DevStash dashboard: a sidebar with all item types and a grid of item cards, each with the color of its type"
      className="grid grid-cols-[3rem_minmax(0,1fr)] overflow-hidden rounded-2xl border bg-background text-[0.8125rem] leading-snug shadow-2xl shadow-black/10 min-[34rem]:grid-cols-[10rem_minmax(0,1fr)] dark:shadow-black/45"
    >
      <PreviewSidebar />
      <div className="grid min-w-0 grid-rows-[auto_minmax(0,1fr)]">
        <PreviewTopBar />
        <div className="grid grid-cols-2 gap-2 p-2.5 min-[34rem]:gap-3 min-[34rem]:p-3.5">
          {PREVIEW_ITEMS.map((item) => (
            <PreviewCard key={item.title} {...item} />
          ))}
        </div>
      </div>
    </div>
  );
}

function PreviewSidebar() {
  return (
    <div className="border-r bg-sidebar px-1.5 py-3.5 min-[34rem]:px-2.5">
      <div className="mb-3 flex items-center gap-2 max-[34rem]:justify-center">
        <AppLogo showName={false} />
        <span className="text-sm font-semibold max-[34rem]:hidden">DevStash</span>
      </div>
      <ul>
        {SORTED_SYSTEM_ITEM_TYPES.map(({ name, slug }, index) => (
          <li
            key={name}
            className={cn(
              "flex items-center gap-2 rounded-md px-2 py-1.75 max-[34rem]:justify-center",
              index === 0 && "bg-sidebar-accent",
            )}
          >
            <ItemTypeIcon type={name} className="size-3.75" />
            <span className="max-[34rem]:hidden">{getItemTypeLabel(slug)}</span>
            <span className="ml-auto text-muted-foreground max-[34rem]:hidden">
              {ITEM_COUNTS[name]}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PreviewTopBar() {
  return (
    <div className="flex justify-between gap-3 border-b px-3.5 py-2.5 whitespace-nowrap">
      <span className="flex h-7.5 min-w-0 flex-[0_1_15rem] items-center gap-1.75 rounded-md bg-muted px-2.5 text-muted-foreground">
        <Search className="size-3.5 shrink-0" />
        <span className="truncate">Search items...</span>
        <kbd className="ml-auto font-mono text-[0.6875rem] max-[34rem]:hidden">⌘K</kbd>
      </span>
      <span className="flex h-7.5 items-center gap-1.75 rounded-md bg-primary px-2.5 font-medium text-primary-foreground">
        <Plus className="size-3.5 shrink-0" />
        <span className="max-[34rem]:hidden">New Item</span>
      </span>
    </div>
  );
}

function PreviewCard({ type, title, description, tags }: PreviewItem) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-lg border border-t-3 bg-card p-2.5 min-[34rem]:p-3",
        getItemTypeClasses(type).borderTop,
      )}
    >
      <div className="flex items-center gap-1.75 font-semibold">
        <ItemTypeIcon type={type} className="size-3.75" />
        <span className="truncate">{title}</span>
      </div>
      <p className="truncate text-muted-foreground">{description}</p>
      <div className="mt-auto flex gap-1.5 pt-1.5">
        {tags.map((tag) => (
          <Badge key={tag} variant="secondary" className="rounded-md px-1.5 font-normal">
            {tag}
          </Badge>
        ))}
      </div>
    </div>
  );
}
