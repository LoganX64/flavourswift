import type { LucideIcon } from 'lucide-react';
import { AlertTriangleIcon, InboxIcon, RefreshCwIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface AdminErrorStateProps {
  message: string;
  onRetry: () => void;
  className?: string;
}

export function AdminErrorState({ message, onRetry, className }: AdminErrorStateProps) {
  return (
    <Card className={cn('border-destructive/30 shadow-none', className)}>
      <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
        <div className="flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangleIcon className="size-5" />
        </div>
        <div>
          <p className="text-sm font-semibold">Something went wrong</p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
        </div>
        <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
          <RefreshCwIcon className="size-4" />
          Retry
        </Button>
      </CardContent>
    </Card>
  );
}

interface AdminInlineErrorProps {
  message: string;
  onRetry: () => void;
  className?: string;
}

/**
 * Compact error notice for transient refresh failures where previously loaded
 * rows are still on screen. The full-page `AdminErrorState` remains the
 * first-load fallback.
 */
export function AdminInlineError({
  message,
  onRetry,
  className,
}: AdminInlineErrorProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3',
        className
      )}
    >
      <div className="flex min-w-0 items-start gap-2">
        <AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
        <p className="text-sm text-muted-foreground">{message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
        <RefreshCwIcon className="size-4" />
        Retry
      </Button>
    </div>
  );
}

interface AdminEmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  className?: string;
}

export function AdminEmptyState({
  title,
  description,
  icon: Icon = InboxIcon,
  action,
  className,
}: AdminEmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 px-6 py-14 text-center',
        className
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-6" />
      </div>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        {description ? (
          <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
