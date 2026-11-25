import { AlertCircle, RotateCcw, SearchX } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface CatalogGridSkeletonProps {
  count?: number;
}

/** Loading skeleton that mirrors the catalog card grid. */
export function CatalogGridSkeleton({ count = 6 }: CatalogGridSkeletonProps) {
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"
      aria-busy="true"
      aria-label="Loading catalog"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl bg-card"
        >
          <div className="p-2 pb-0">
            <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
          </div>
          <div className="flex flex-col gap-3 p-4">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3 w-1/2" />
            <div className="flex items-center justify-between gap-3 pt-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

interface CatalogErrorStateProps {
  message: string;
  onRetry: () => void;
}

/** Retryable catalog error state. Filters are preserved by the caller. */
export function CatalogErrorState({ message, onRetry }: CatalogErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[2rem] border-2 border-dashed border-muted bg-card/60 px-6 py-16 text-center shadow-inner">
      <div className="flex size-14 items-center justify-center rounded-2xl border bg-background shadow-sm">
        <AlertCircle className="size-6 text-destructive" />
      </div>
      <h3 className="text-lg font-extrabold text-foreground">
        Could not load the catalog
      </h3>
      <p className="max-w-sm text-xs font-semibold text-muted-foreground">
        {message}
      </p>
      <Button
        type="button"
        variant="outline"
        onClick={onRetry}
        className="mt-2 h-9 gap-1.5 text-xs font-bold"
      >
        <RotateCcw className="size-3.5" />
        Try again
      </Button>
    </div>
  );
}

interface CatalogEmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  children?: ReactNode;
}

/** Honest empty state with an optional reset action and extra actions. */
export function CatalogEmptyState({
  title,
  description,
  actionLabel,
  onAction,
  children,
}: CatalogEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[2rem] border-2 border-dashed border-muted bg-card/60 px-6 py-16 text-center shadow-inner">
      <div className="flex size-14 items-center justify-center rounded-2xl border bg-background shadow-sm">
        <SearchX className="size-6 text-primary/60" />
      </div>
      <h3 className="text-lg font-extrabold text-foreground">{title}</h3>
      <p className="max-w-sm text-xs font-semibold text-muted-foreground">
        {description}
      </p>
      {actionLabel && onAction ? (
        <Button
          type="button"
          onClick={onAction}
          className="mt-2 h-9 gap-1.5 text-xs font-bold"
        >
          <RotateCcw className="size-3.5" />
          {actionLabel}
        </Button>
      ) : null}
      {children ? <div className="mt-1">{children}</div> : null}
    </div>
  );
}
