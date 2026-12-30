export interface CollectionSummary {
  id: string;
  name: string;
}

export interface CollectionDetails extends CollectionSummary {
  description: string | null;
  isFavorite: boolean;
}
