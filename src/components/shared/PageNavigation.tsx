import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { getPageEntries, getPageHref } from "@/lib/pagination";

interface PageNavigationProps {
  pathname: string;
  page: number;
  totalPages: number;
}

export function PageNavigation({ pathname, page, totalPages }: PageNavigationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <Pagination aria-label="Pagination">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious href={page > 1 ? getPageHref(pathname, page - 1) : undefined} />
        </PaginationItem>
        {getPageEntries(page, totalPages).map((entry) => (
          <PaginationItem key={entry}>
            {typeof entry === "number" ? (
              <PaginationLink
                href={getPageHref(pathname, entry)}
                isActive={entry === page}
                aria-label={`Page ${entry}`}
              >
                {entry}
              </PaginationLink>
            ) : (
              <PaginationEllipsis />
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext
            href={page < totalPages ? getPageHref(pathname, page + 1) : undefined}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
