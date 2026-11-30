import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ErrorFallback } from './ErrorFallback'
import { reportClientError } from '@/utils/error-reporting'

export interface ErrorBoundaryFallbackProps {
  error: Error
  reset: () => void
}

interface AppErrorBoundaryProps {
  children: ReactNode
  /** Log scope, for example `app-root` or the current route path. */
  scope?: string
  /** Signed-in user id for the error report. Never rendered. */
  userId?: string | null
  /**
   * When this value changes, a caught error is cleared automatically without
   * remounting the child tree. Route boundaries pass the current location.
   */
  resetKey?: string
  /** Optional custom fallback. Receives the error and a reset function. */
  fallback?: (props: ErrorBoundaryFallbackProps) => ReactNode
  /** Called after a manual reset, not when resetKey changes. */
  onReset?: () => void
}

interface AppErrorBoundaryState {
  error: Error | null
}

/**
 * Class error boundary used at the app root and inside route layouts.
 *
 * Error boundaries catch render/lifecycle errors in their subtree, including
 * lazy-chunk failures surfaced through Suspense. They do not catch event-handler
 * errors, async rejections, or errors thrown inside the fallback itself, so
 * those paths still need their own handling.
 */
export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportClientError({
      error,
      scope: this.props.scope ?? 'ui',
      userId: this.props.userId,
      componentStack: info.componentStack,
    })
  }

  componentDidUpdate(prevProps: AppErrorBoundaryProps) {
    // Navigating away from the failed route should clear the fallback. Updating
    // state here (rather than remounting via a key) keeps the surrounding
    // layout, navbar, and sidebar mounted.
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }

  reset = () => {
    this.setState({ error: null })
    this.props.onReset?.()
  }

  render() {
    const { error } = this.state

    if (!error) {
      return this.props.children
    }

    if (this.props.fallback) {
      return this.props.fallback({ error, reset: this.reset })
    }

    return <ErrorFallback error={error} onRetry={this.reset} />
  }
}
