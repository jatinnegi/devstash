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

export interface ItemDetail extends DashboardItem {
  itemType: ItemTypeDetails;
  content: string | null;
  language: string | null;
  url: string | null;
  fileName: string | null;
  updatedAt: string;
  collections: ItemCollectionSummary[];
}

export type ItemDetailResponse =
  | { success: true; data: ItemDetail }
  | { success: false; error: string };
