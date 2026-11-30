import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface OrdersSyncBannerProps {
  /** A background retry is scheduled or in flight. */
  isReconnecting: boolean;
  /** Automatic polling stopped after the consecutive-failure cap. */
  isPollingPaused: boolean;
  /** Last refresh error, shown as supporting detail when available. */
  message?: string | null;
  /** Resets the backoff and fetches immediately. */
  onRetry: () => void;
}

/**
 * Inline status for the restaurant order poller. Background failures must not
 * toast every 30 seconds, so the hook reports them here instead: a reconnecting
 * notice while backoff is running, and a paused notice with a manual retry once
 * automatic polling gives up.
 */
export function OrdersSyncBanner({
  isReconnecting,
  isPollingPaused,
  message,
  onRetry,
}: OrdersSyncBannerProps) {
  if (!isReconnecting && !isPollingPaused) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={
            isPollingPaused
              ? "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive"
              : "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
          }
        >
          {isPollingPaused ? (
            <AlertTriangle className="size-4" aria-hidden="true" />
          ) : (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">
            {isPollingPaused ? "Live updates paused" : "Reconnecting…"}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {isPollingPaused
              ? message ??
                "Automatic refresh stopped after repeated failures. Retry to resume."
              : "Orders could not be refreshed. Retrying automatically with backoff."}
          </p>
        </div>
      </div>

      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 shrink-0 gap-1.5 self-start sm:self-auto"
        onClick={onRetry}
      >
        <RefreshCw className="size-3.5" aria-hidden="true" />
        Retry now
      </Button>
    </div>
  );
}
