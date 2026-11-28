import * as React from 'react';
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  Columns3Icon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

const DEFAULT_PAGE_SIZES = [10, 20, 50] as const;

/**
 * The bordered, rounded surface used by every dashboard data table. Kept in
 * one place so admin and restaurant tables share the shadcn data-table shell.
 */
function DataTableSurface({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="data-table-surface"
      className={cn('overflow-hidden rounded-lg border bg-card', className)}
      {...props}
    />
  );
}

function DataTableToolbar({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="data-table-toolbar"
      className={cn(
        'flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between',
        className
      )}
      {...props}
    />
  );
}

function DataTableFilters({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="data-table-filters"
      className={cn(
        'flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center',
        className
      )}
      {...props}
    />
  );
}

export interface DataTableColumnOption {
  id: string;
  label: string;
  visible: boolean;
  canHide?: boolean;
}

interface DataTableColumnToggleProps {
  columns: DataTableColumnOption[];
  onToggle: (columnId: string) => void;
  className?: string;
}

/** "Customize Columns" dropdown matching the official dashboard-01 table. */
function DataTableColumnToggle({
  columns,
  onToggle,
  className,
}: DataTableColumnToggleProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn('h-9 gap-2', className)}
        >
          <Columns3Icon className="size-4" />
          <span className="hidden lg:inline">Customize Columns</span>
          <span className="lg:hidden">Columns</span>
          <ChevronDownIcon className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {columns.map((column) => (
          <DropdownMenuCheckboxItem
            key={column.id}
            checked={column.visible}
            disabled={column.canHide === false}
            onCheckedChange={() => onToggle(column.id)}
            onSelect={(event) => event.preventDefault()}
          >
            {column.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface DataTablePaginationProps {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: readonly number[];
  itemLabel?: string;
  selectedCount?: number;
  disabled?: boolean;
  className?: string;
}

/**
 * Footer with rows-per-page, "Page X of Y" and first/previous/next/last
 * controls, mirroring the shadcn data-table pagination.
 */
function DataTablePagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  itemLabel = 'row',
  selectedCount,
  disabled = false,
  className,
}: DataTablePaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const canGoBack = safePage > 1 && !disabled;
  const canGoForward = safePage < safeTotalPages && !disabled;
  const itemPlural = total === 1 ? '' : 's';

  return (
    <div
      data-slot="data-table-pagination"
      className={cn(
        'flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <p className="flex-1 text-sm text-muted-foreground">
        {selectedCount !== undefined
          ? `${selectedCount} of ${total.toLocaleString()} ${itemLabel}${itemPlural} selected.`
          : `${total.toLocaleString()} ${itemLabel}${itemPlural}`}
      </p>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6 lg:gap-8">
        {onPageSizeChange ? (
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium">Rows per page</p>
            <Select
              value={String(pageSize)}
              onValueChange={(value) => onPageSizeChange(Number(value))}
            >
              <SelectTrigger
                className="h-8 w-[72px]"
                aria-label="Rows per page"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent side="top">
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-3 sm:justify-start">
          <p className="whitespace-nowrap text-sm font-medium">
            Page {safePage} of {safeTotalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon-sm"
              className="hidden sm:inline-flex"
              onClick={() => onPageChange(1)}
              disabled={!canGoBack}
              aria-label="Go to first page"
            >
              <ChevronsLeftIcon className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => onPageChange(safePage - 1)}
              disabled={!canGoBack}
              aria-label="Go to previous page"
            >
              <ChevronLeftIcon className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => onPageChange(safePage + 1)}
              disabled={!canGoForward}
              aria-label="Go to next page"
            >
              <ChevronRightIcon className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              className="hidden sm:inline-flex"
              onClick={() => onPageChange(safeTotalPages)}
              disabled={!canGoForward}
              aria-label="Go to last page"
            >
              <ChevronsRightIcon className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export {
  DataTableSurface,
  DataTableToolbar,
  DataTableFilters,
  DataTableColumnToggle,
  DataTablePagination,
};
