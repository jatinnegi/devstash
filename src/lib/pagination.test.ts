import { describe, expect, it, vi } from "vitest";

import {
  COLLECTIONS_PER_PAGE,
  getPageEntries,
  getPageHref,
  ITEMS_PER_PAGE,
  loadPage,
  parsePage,
} from "@/lib/pagination";

describe("page sizes", () => {
  it.each([
    ["ITEMS_PER_PAGE", ITEMS_PER_PAGE],
    ["COLLECTIONS_PER_PAGE", COLLECTIONS_PER_PAGE],
  ])("%s fills every row with 1, 2 or 3 cards per row", (_name, pageSize) => {
    expect(pageSize % 6).toBe(0);
  });
});

describe("parsePage", () => {
  it.each([
    ["1", 1],
    ["12", 12],
  ])("reads %j", (value, expected) => {
    expect(parsePage(value)).toBe(expected);
  });

  it.each([[undefined], [""], ["0"], ["-1"], ["1.5"], ["abc"], ["999999999999"], [["2", "3"]]])(
    "falls back to the first page for %j",
    (value) => {
      expect(parsePage(value)).toBe(1);
    },
  );
});

describe("getPageHref", () => {
  it("only adds the page number after the first page", () => {
    expect(getPageHref("/collections", 1)).toBe("/collections");
    expect(getPageHref("/collections", 2)).toBe("/collections?page=2");
  });
});

describe("loadPage", () => {
  const ROWS = Array.from({ length: 25 }, (_, i) => i + 1);

  function load(page: number, rows = ROWS) {
    const loadRows = vi.fn(async ({ skip, take }: { skip: number; take: number }) =>
      rows.slice(skip, skip + take),
    );
    return { loadRows, result: loadPage(page, 10, async () => rows.length, loadRows) };
  }

  it("loads only the rows of the page", async () => {
    const { loadRows, result } = load(2);

    expect(await result).toEqual({ rows: ROWS.slice(10, 20), total: 25, page: 2, totalPages: 3 });
    expect(loadRows).toHaveBeenCalledExactlyOnceWith({ skip: 10, take: 10 });
  });

  it("returns the last page for a page after it", async () => {
    expect(await load(9).result).toEqual({
      rows: ROWS.slice(20),
      total: 25,
      page: 3,
      totalPages: 3,
    });
  });

  it("doesn't add an empty page when the last one is full", async () => {
    expect(await load(3, ROWS.slice(0, 20)).result).toMatchObject({ page: 2, totalPages: 2 });
  });

  it("returns one empty page when there are no rows", async () => {
    expect(await load(1, []).result).toEqual({ rows: [], total: 0, page: 1, totalPages: 1 });
  });
});

describe("getPageEntries", () => {
  it.each([
    [1, 1, [1]],
    [4, 7, [1, 2, 3, 4, 5, 6, 7]],
    [1, 8, [1, 2, 3, 4, 5, "gap-end", 8]],
    [4, 8, [1, 2, 3, 4, 5, "gap-end", 8]],
    [5, 8, [1, "gap-start", 4, 5, 6, 7, 8]],
    [8, 8, [1, "gap-start", 4, 5, 6, 7, 8]],
    [5, 10, [1, "gap-start", 4, 5, 6, "gap-end", 10]],
  ])("page %i of %i", (page, totalPages, expected) => {
    expect(getPageEntries(page, totalPages)).toEqual(expected);
  });
});
