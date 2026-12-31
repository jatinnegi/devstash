import {
  Code,
  File,
  Image,
  Link,
  type LucideIcon,
  Sparkles,
  StickyNote,
  Terminal,
} from "lucide-react";

import type { ItemKind } from "@/types/items";

// System types seeded by prisma/seed.ts (isSystem: true, userId: null).
export const SYSTEM_ITEM_TYPES = [
  {
    name: "snippet",
    slug: "snippets",
    icon: "Code",
    color: "#3b82f6",
    contentType: "TEXT",
    pro: false,
  },
  {
    name: "prompt",
    slug: "prompts",
    icon: "Sparkles",
    color: "#8b5cf6",
    contentType: "TEXT",
    pro: false,
  },
  {
    name: "command",
    slug: "commands",
    icon: "Terminal",
    color: "#f97316",
    contentType: "TEXT",
    pro: false,
  },
  {
    name: "note",
    slug: "notes",
    icon: "StickyNote",
    color: "#fde047",
    contentType: "TEXT",
    pro: false,
  },
  {
    name: "link",
    slug: "links",
    icon: "Link",
    color: "#10b981",
    contentType: "URL",
    pro: false,
  },
  {
    name: "file",
    slug: "files",
    icon: "File",
    color: "#6b7280",
    contentType: "FILE",
    pro: true,
  },
  {
    name: "image",
    slug: "images",
    icon: "Image",
    color: "#ec4899",
    contentType: "FILE",
    pro: true,
  },
] as const;

export type SystemItemType = (typeof SYSTEM_ITEM_TYPES)[number];

// The type of an `/items/[type]` page; undefined for custom types, whose items can't be created
// yet. By slug, because a custom type can share its name with a system type but not its page.
export function getSystemItemType(slug: string): SystemItemType | undefined {
  return SYSTEM_ITEM_TYPES.find((type) => type.slug === slug);
}

// Display order of item types in the sidebar. Unknown (custom) types go last.
const ITEM_TYPE_DISPLAY_ORDER = [
  "snippet",
  "prompt",
  "command",
  "note",
  "file",
  "image",
  "link",
];

export function getItemTypeSortIndex(typeName: string): number {
  const index = ITEM_TYPE_DISPLAY_ORDER.indexOf(typeName);
  return index === -1 ? ITEM_TYPE_DISPLAY_ORDER.length : index;
}

export const SORTED_SYSTEM_ITEM_TYPES: readonly SystemItemType[] = [...SYSTEM_ITEM_TYPES].sort(
  (a, b) => getItemTypeSortIndex(a.name) - getItemTypeSortIndex(b.name),
);

// Display name of a type, from its slug or name: "snippets" → "Snippets", "snippet" → "Snippet".
export function getItemTypeLabel(slugOrName: string): string {
  return slugOrName.charAt(0).toUpperCase() + slugOrName.slice(1);
}

const PRO_ITEM_TYPE_NAMES: readonly string[] = SYSTEM_ITEM_TYPES.filter(
  (type) => type.pro,
).map((type) => type.name);

// Only system types can be Pro-only; custom types are never flagged.
export function isProItemType(type: {
  name: string;
  isSystem: boolean;
}): boolean {
  return type.isSystem && PRO_ITEM_TYPE_NAMES.includes(type.name);
}

const CODE_ITEM_TYPE_NAMES: readonly string[] = ["snippet", "command"];

export interface ItemTypeFields {
  content: boolean;
  language: boolean;
  url: boolean;
  // Chosen when the item is created; can't be replaced later.
  file: boolean;
}

// The type-specific fields; every item has a title, description and tags.
export function getItemTypeFields({ contentType, typeName }: ItemKind): ItemTypeFields {
  return {
    content: contentType === "TEXT",
    language: contentType === "TEXT" && CODE_ITEM_TYPE_NAMES.includes(typeName),
    url: contentType === "URL",
    file: contentType === "FILE",
  };
}

const ITEM_TYPE_ICONS: Record<string, LucideIcon> = {
  Code,
  Sparkles,
  Terminal,
  StickyNote,
  Link,
  File,
  Image,
};

export function getItemTypeIcon(iconName: string): LucideIcon {
  return ITEM_TYPE_ICONS[iconName] ?? File;
}

export interface ItemTypeClasses {
  border: string;
  borderTop: string;
  iconBg: string;
  // A light background for larger areas.
  tint: string;
  // The full color with readable text on it. The shadow color needs a shadow size to show.
  tile: string;
  // Readable as text in light and dark mode, unlike the exact color.
  text: string;
}

// Static class strings so Tailwind can detect them at build time.
const ITEM_TYPE_CLASSES: Record<string, ItemTypeClasses> = {
  snippet: {
    border: "border-l-[#3b82f6]",
    borderTop: "border-t-[#3b82f6]",
    iconBg: "bg-[#3b82f6]/10",
    tint: "bg-[#3b82f6]/17",
    tile: "bg-[#3b82f6] text-white shadow-[#3b82f6]/50",
    text: "text-blue-600 dark:text-blue-400",
  },
  prompt: {
    border: "border-l-[#8b5cf6]",
    borderTop: "border-t-[#8b5cf6]",
    iconBg: "bg-[#8b5cf6]/10",
    tint: "bg-[#8b5cf6]/17",
    tile: "bg-[#8b5cf6] text-white shadow-[#8b5cf6]/50",
    text: "text-violet-600 dark:text-violet-400",
  },
  command: {
    border: "border-l-[#f97316]",
    borderTop: "border-t-[#f97316]",
    iconBg: "bg-[#f97316]/10",
    tint: "bg-[#f97316]/17",
    tile: "bg-[#f97316] text-white shadow-[#f97316]/50",
    text: "text-orange-600 dark:text-orange-400",
  },
  note: {
    border: "border-l-[#fde047]",
    borderTop: "border-t-[#fde047]",
    iconBg: "bg-[#fde047]/10",
    tint: "bg-[#fde047]/17",
    tile: "bg-[#fde047] text-neutral-900 shadow-[#fde047]/50",
    text: "text-yellow-600 dark:text-yellow-300",
  },
  link: {
    border: "border-l-[#10b981]",
    borderTop: "border-t-[#10b981]",
    iconBg: "bg-[#10b981]/10",
    tint: "bg-[#10b981]/17",
    tile: "bg-[#10b981] text-white shadow-[#10b981]/50",
    text: "text-emerald-600 dark:text-emerald-400",
  },
  file: {
    border: "border-l-[#6b7280]",
    borderTop: "border-t-[#6b7280]",
    iconBg: "bg-[#6b7280]/10",
    tint: "bg-[#6b7280]/17",
    tile: "bg-[#6b7280] text-white shadow-[#6b7280]/50",
    text: "text-gray-600 dark:text-gray-400",
  },
  image: {
    border: "border-l-[#ec4899]",
    borderTop: "border-t-[#ec4899]",
    iconBg: "bg-[#ec4899]/10",
    tint: "bg-[#ec4899]/17",
    tile: "bg-[#ec4899] text-white shadow-[#ec4899]/50",
    text: "text-pink-600 dark:text-pink-400",
  },
};

const FALLBACK_TYPE_CLASSES: ItemTypeClasses = {
  border: "border-l-border",
  borderTop: "border-t-border",
  iconBg: "bg-muted",
  tint: "bg-muted",
  tile: "bg-muted text-foreground",
  text: "text-muted-foreground",
};

export function getItemTypeClasses(typeName: string): ItemTypeClasses {
  return ITEM_TYPE_CLASSES[typeName] ?? FALLBACK_TYPE_CLASSES;
}
