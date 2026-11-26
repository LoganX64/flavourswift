import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface CatalogPaginationProps {
  page: number;
  totalPages: number;
  total: number;
  itemLabel: string;
  disabled?: boolean;
  className?: string;
  onPageChange: (page: number) => void;
}

/** Page window of at most five page numbers, clamped to the range. */
function getPageNumbers(page: number, totalPages: number): number[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  return Array.from({ length: 5 }, (_, index) => start + index);
}

/** Shared server-pagination controls for the public catalog pages. */
export function CatalogPagination({
  page,
  totalPages,
  total,
  itemLabel,
  disabled = false,
  className,
  onPageChange,
}: CatalogPaginationProps) {
  if (totalPages <= 1) return null;

  const pageNumbers = getPageNumbers(page, totalPages);

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-4 rounded-xl bg-card p-3',
        className
      )}
    >
      <div className="text-xs font-bold text-muted-foreground/80">
        Showing page <span className="font-black text-primary">{page}</span> of{' '}
        <span className="font-black text-foreground">{totalPages}</span> ·{' '}
        {total} {itemLabel}
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => onPageChange(page - 1)}
          disabled={disabled || page <= 1}
          aria-label="Previous page"
          className="size-8 rounded-lg bg-background"
        >
          <ChevronLeft className="size-4" />
        </Button>

        {pageNumbers.map((pageNumber) => (
          <Button
            key={pageNumber}
            type="button"
            onClick={() => onPageChange(pageNumber)}
            disabled={disabled}
            variant={page === pageNumber ? 'default' : 'outline'}
            aria-current={page === pageNumber ? 'page' : undefined}
            className="size-8 rounded-lg p-0 text-xs font-bold"
          >
            {pageNumber}
          </Button>
        ))}

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => onPageChange(page + 1)}
          disabled={disabled || page >= totalPages}
          aria-label="Next page"
          className="size-8 rounded-lg bg-background"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
