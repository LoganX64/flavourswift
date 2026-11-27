import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface OrderPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/** Shared numbered pagination used by the customer order surfaces. */
export function OrderPagination({
  page,
  totalPages,
  onPageChange,
}: OrderPaginationProps) {
  const pageNumbers = useMemo(() => {
    const start = Math.max(1, Math.min(page - 2, totalPages - 4));
    const end = Math.min(totalPages, start + 4);
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  }, [page, totalPages]);

  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 pb-2 pt-4">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-10 rounded-xl"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page === 1}
        aria-label="Previous page"
      >
        <ChevronLeft className="size-5" />
      </Button>

      {pageNumbers.map((pageNumber) => (
        <Button
          type="button"
          key={pageNumber}
          variant={page === pageNumber ? 'default' : 'ghost'}
          size="icon"
          className="size-10 rounded-xl font-bold"
          onClick={() => onPageChange(pageNumber)}
          aria-label={`Page ${pageNumber}`}
          aria-current={page === pageNumber ? 'page' : undefined}
        >
          {pageNumber}
        </Button>
      ))}

      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-10 rounded-xl"
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        aria-label="Next page"
      >
        <ChevronRight className="size-5" />
      </Button>
    </div>
  );
}
