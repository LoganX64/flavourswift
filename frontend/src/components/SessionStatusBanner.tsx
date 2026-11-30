import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { Button } from "./ui/button";

/**
 * Non-blocking notice shown when the session probe failed for an ambiguous
 * reason (network error, timeout, proxy 5xx). The last known user is kept, so
 * this offers a manual retry instead of silently signing the user out.
 */
export function SessionStatusBanner() {
  const { sessionError, isLoading, checkSession } = useAuth();

  if (!sessionError) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-20 z-60 mx-auto flex max-w-md items-start gap-3 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-lg sm:bottom-6 sm:left-1/2 sm:right-auto sm:-translate-x-1/2"
    >
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="size-4" aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">
          Session check failed
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">{sessionError}</p>
      </div>

      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 shrink-0"
        onClick={() => void checkSession()}
        disabled={isLoading}
      >
        {isLoading ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <RefreshCw className="size-3.5" />
        )}
        {isLoading ? "Checking" : "Retry"}
      </Button>
    </div>
  );
}
