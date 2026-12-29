// Shared by the lists and their loading skeletons, so both have the same columns.
export const ITEM_GRID_CLASSES =
  "grid grid-cols-1 gap-4 md:group-data-[sidebar=collapsed]/app:grid-cols-2 lg:grid-cols-2";

// The more specific sidebar rule above would win over a plain `xl:grid-cols-3`.
export const IMAGE_GRID_CLASSES = `${ITEM_GRID_CLASSES} xl:grid-cols-3 xl:group-data-[sidebar=collapsed]/app:grid-cols-3`;
