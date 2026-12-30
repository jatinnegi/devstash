import { describe, expect, it } from "vitest";

import {
  FAVORITE_COLLECTION_SORTS,
  sortFavoriteCollections,
  sortFavoriteItems,
  type FavoriteCollectionSort,
  type FavoriteItemSort,
} from "@/lib/favorites";
import type { DashboardItem } from "@/types/dashboard";

function createItem(title: string, createdAt: string, typeName: string | null): DashboardItem {
  return {
    id: title,
    title,
    description: "",
    isFavorite: true,
    isPinned: false,
    tags: [],
    createdAt,
    fileName: null,
    fileSize: null,
    itemType: typeName ? { id: typeName, name: typeName, icon: "File", color: "#000000" } : null,
  };
}

const ITEMS = [
  createItem("banana", "2026-01-02T10:00:00.000Z", "link"),
  createItem("Apple", "2026-01-03T10:00:00.000Z", "snippet"),
  createItem("cherry", "2026-01-01T10:00:00.000Z", "note"),
  createItem("Date", "2026-01-04T10:00:00.000Z", "note"),
];

describe("sortFavoriteItems", () => {
  it.each<[FavoriteItemSort, string[]]>([
    ["newest", ["Date", "Apple", "banana", "cherry"]],
    ["oldest", ["cherry", "banana", "Apple", "Date"]],
    ["name-asc", ["Apple", "banana", "cherry", "Date"]],
    ["name-desc", ["Date", "cherry", "banana", "Apple"]],
    // Sidebar order: snippets, notes, links. The newer note comes first.
    ["type", ["Apple", "Date", "cherry", "banana"]],
  ])("sorts by %s", (sort, expected) => {
    expect(sortFavoriteItems(ITEMS, sort).map((item) => item.title)).toEqual(expected);
  });

  it("puts custom types after the system types, by name", () => {
    const items = [
      createItem("b", "2026-01-01T10:00:00.000Z", "workflow"),
      createItem("a", "2026-01-01T10:00:00.000Z", "diagram"),
      createItem("c", "2026-01-01T10:00:00.000Z", "link"),
    ];

    expect(sortFavoriteItems(items, "type").map((item) => item.title)).toEqual(["c", "a", "b"]);
  });

  it("doesn't change the given list", () => {
    const items = [...ITEMS];

    sortFavoriteItems(items, "name-asc");

    expect(items).toEqual(ITEMS);
  });
});

describe("sortFavoriteCollections", () => {
  const COLLECTIONS = [
    { id: "col1", name: "Step 10", createdAt: "2026-01-02T10:00:00.000Z" },
    { id: "col2", name: "step 2", createdAt: "2026-01-03T10:00:00.000Z" },
    { id: "col3", name: "DevOps", createdAt: "2026-01-01T10:00:00.000Z" },
  ];

  it.each<[FavoriteCollectionSort, string[]]>([
    ["newest", ["col2", "col1", "col3"]],
    ["oldest", ["col3", "col1", "col2"]],
    ["name-asc", ["col3", "col2", "col1"]],
    ["name-desc", ["col1", "col2", "col3"]],
  ])("sorts by %s", (sort, expected) => {
    expect(sortFavoriteCollections(COLLECTIONS, sort).map(({ id }) => id)).toEqual(expected);
  });

  it("has no type option", () => {
    expect(FAVORITE_COLLECTION_SORTS).not.toContain("type");
  });
});
