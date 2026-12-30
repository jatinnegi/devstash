import { z } from "zod";

// Multiples of 6, because the grids show 1, 2 or 3 cards per row: a full page has no gaps.
export const ITEMS_PER_PAGE = 24;
export const COLLECTIONS_PER_PAGE = 24;

export const PAGE_PARAM = "page";

// The most entries that `getPageEntries` returns: both ends, both gaps and three in the middle.
const MAX_PAGE_ENTRIES = 7;
const EDGE_PAGE_COUNT = MAX_PAGE_ENTRIES - 2;

// The upper limit keeps the database offset within range.
const pageSchema = z.coerce.number().int().min(1).max(100_000).catch(1);

export interface PaginatedResult<T> {
  rows: T[];
  total: number;
  page: number;
  totalPages: number;
}

export interface PageRange {
  skip: number;
  take: number;
}

export type PageEntry = number | "gap-start" | "gap-end";

// The page number from the URL; 1 if it is missing or invalid.
export function parsePage(value: string | string[] | undefined): number {
  return pageSchema.parse(value);
}

// The first page has no param, so each page has a single URL.
export function getPageHref(pathname: string, page: number): string {
  return page === 1 ? pathname : `${pathname}?${PAGE_PARAM}=${page}`;
}

// Loads one page and the total. A page after the last one returns the last one instead, for
// example after deleting the only item on it.
export async function loadPage<T>(
  page: number,
  pageSize: number,
  countRows: () => Promise<number>,
  loadRows: (range: PageRange) => Promise<T[]>,
): Promise<PaginatedResult<T>> {
  const getRange = (page: number) => ({ skip: (page - 1) * pageSize, take: pageSize });

  const [total, rows] = await Promise.all([countRows(), loadRows(getRange(page))]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (page <= totalPages) {
    return { rows, total, page, totalPages };
  }
  return { rows: await loadRows(getRange(totalPages)), total, page: totalPages, totalPages };
}

function getPageRange(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

// The page numbers to link to, with gaps when there are too many: 1 … 4 5 6 … 10.
export function getPageEntries(page: number, totalPages: number): PageEntry[] {
  if (totalPages <= MAX_PAGE_ENTRIES) {
    return getPageRange(1, totalPages);
  }
  if (page < EDGE_PAGE_COUNT) {
    return [...getPageRange(1, EDGE_PAGE_COUNT), "gap-end", totalPages];
  }
  if (page > totalPages - EDGE_PAGE_COUNT + 1) {
    return [1, "gap-start", ...getPageRange(totalPages - EDGE_PAGE_COUNT + 1, totalPages)];
  }
  return [1, "gap-start", page - 1, page, page + 1, "gap-end", totalPages];
}
