export interface CollectionSummary {
  id: string;
  name: string;
}

export interface CollectionOption extends CollectionSummary {
  itemCount: number;
}

export interface FavoriteCollection extends CollectionSummary {
  createdAt: string;
}

export interface CollectionDetails extends CollectionSummary {
  description: string | null;
  isFavorite: boolean;
}
