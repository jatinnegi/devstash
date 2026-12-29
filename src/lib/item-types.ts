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

type SystemItemType = (typeof SYSTEM_ITEM_TYPES)[number];
export type CreatableItemType = Exclude<SystemItemType, { contentType: "FILE" }>;

// Types that can be created from a form. Files and images need an upload.
export const CREATABLE_ITEM_TYPES = SYSTEM_ITEM_TYPES.filter(
  (type): type is CreatableItemType => type.contentType !== "FILE",
);

// The type of an `/items/[type]` page, if items of that type can be created. By slug, because a
// custom type can share its name with a system type but not its page.
export function getCreatableItemType(slug: string): CreatableItemType | undefined {
  return CREATABLE_ITEM_TYPES.find((type) => type.slug === slug);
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
}

// The type-specific fields that can be edited; every item has a title, description and tags.
export function getItemTypeFields({ contentType, typeName }: ItemKind): ItemTypeFields {
  return {
    content: contentType === "TEXT",
    language: contentType === "TEXT" && CODE_ITEM_TYPE_NAMES.includes(typeName),
    url: contentType === "URL",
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
  iconBg: string;
}

// Static class strings so Tailwind can detect them at build time.
const ITEM_TYPE_CLASSES: Record<string, ItemTypeClasses> = {
  snippet: { border: "border-l-[#3b82f6]", iconBg: "bg-[#3b82f6]/10" },
  prompt: { border: "border-l-[#8b5cf6]", iconBg: "bg-[#8b5cf6]/10" },
  command: { border: "border-l-[#f97316]", iconBg: "bg-[#f97316]/10" },
  note: { border: "border-l-[#fde047]", iconBg: "bg-[#fde047]/10" },
  link: { border: "border-l-[#10b981]", iconBg: "bg-[#10b981]/10" },
  file: { border: "border-l-[#6b7280]", iconBg: "bg-[#6b7280]/10" },
  image: { border: "border-l-[#ec4899]", iconBg: "bg-[#ec4899]/10" },
};

const FALLBACK_TYPE_CLASSES: ItemTypeClasses = {
  border: "border-l-border",
  iconBg: "bg-muted",
};

export function getItemTypeClasses(typeName: string): ItemTypeClasses {
  return ITEM_TYPE_CLASSES[typeName] ?? FALLBACK_TYPE_CLASSES;
}
