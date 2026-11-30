import { Loader2 } from 'lucide-react'

/**
 * Lightweight fallback shown while a lazily loaded route chunk is fetched.
 * Kept dependency-free so it can render before any page code is available.
 */
export function RouteFallback() {
  return (
    <div
      className="min-h-[70vh] flex flex-col items-center justify-center gap-4"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
      <p className="text-muted-foreground font-medium text-sm">Loading…</p>
    </div>
  )
}
