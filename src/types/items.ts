import type { ContentType } from "@/generated/prisma/client";
import type { DashboardItem } from "@/types/dashboard";

export interface ItemTypeDetails {
  id: string;
  name: string;
  slug: string;
  icon: string;
  color: string;
}

export interface ItemCollectionSummary {
  id: string;
  name: string;
}

// What decides which fields an item has.
export interface ItemKind {
  contentType: ContentType;
  typeName: string;
}

export interface ItemDetail extends DashboardItem {
  itemType: ItemTypeDetails;
  contentType: ContentType;
  content: string | null;
  language: string | null;
  url: string | null;
  fileName: string | null;
  fileSize: number | null;
  updatedAt: string;
  collections: ItemCollectionSummary[];
}

export type ItemDetailResponse =
  | { success: true; data: ItemDetail }
  | { success: false; error: string };
