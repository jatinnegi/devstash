export interface DashboardItemType {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface DashboardStats {
  items: number;
  collections: number;
  favoriteItems: number;
  favoriteCollections: number;
}

export interface DashboardCollection {
  id: string;
  name: string;
  description: string;
  isFavorite: boolean;
  itemCount: number;
  dominantType: DashboardItemType | null;
  types: DashboardItemType[];
}

export interface DashboardItem {
  id: string;
  title: string;
  description: string;
  isFavorite: boolean;
  isPinned: boolean;
  tags: string[];
  createdAt: string;
  itemType: DashboardItemType | null;
}

export interface DashboardData {
  stats: DashboardStats;
  recentCollections: DashboardCollection[];
  pinnedItems: DashboardItem[];
  recentItems: DashboardItem[];
}
