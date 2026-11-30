import { AlertTriangle, Home, RefreshCw, RotateCcw } from "lucide-react";
import { Button } from "./ui/button";

interface ErrorFallbackProps {
  error?: Error | null;
  /** Re-renders the boundary children. Omit when no retry is possible. */
  onRetry?: () => void;
  /** Router-aware home navigation. Falls back to a full navigation. */
  onGoHome?: () => void;
  title?: string;
  description?: string;
}

/**
 * Friendly recovery screen shared by the top-level and route-level error
 * boundaries. It is intentionally dependency-free apart from the design-system
 * button so it can render even when most of the app failed.
 */
export function ErrorFallback({
  error,
  onRetry,
  onGoHome,
  title = "Something went wrong",
  description = "We couldn't display this page. Your data is safe. Try again, or go back to the home page.",
}: ErrorFallbackProps) {
  const handleReload = () => {
    window.location.reload();
  };

  const handleGoHome =
    onGoHome ??
    (() => {
      window.location.assign("/");
    });

  return (
    <div
      role="alert"
      className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center"
    >
      <div className="mb-6 flex size-16 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="size-8 text-destructive" aria-hidden="true" />
      </div>

      <h1 className="mb-2 text-2xl font-bold tracking-tight">{title}</h1>
      <p className="mb-8 max-w-md text-muted-foreground">{description}</p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {onRetry ? (
          <Button onClick={onRetry}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Try again
          </Button>
        ) : null}
        <Button variant="outline" onClick={handleReload}>
          <RefreshCw className="size-4" aria-hidden="true" />
          Reload page
        </Button>
        <Button variant="ghost" onClick={handleGoHome}>
          <Home className="size-4" aria-hidden="true" />
          Go home
        </Button>
      </div>

      {import.meta.env.DEV && error ? (
        <details className="mt-8 w-full max-w-xl text-left">
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
            Error details (development only)
          </summary>
          <pre className="mt-2 overflow-auto rounded-lg border bg-muted/50 p-3 text-xs whitespace-pre-wrap wrap-break-word text-muted-foreground">
            {error.message}
          </pre>
        </details>
      ) : null}
    </div>
  );
}
