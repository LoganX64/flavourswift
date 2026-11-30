import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { AppErrorBoundary } from './AppErrorBoundary'
import { ErrorFallback } from './ErrorFallback'

interface RouteErrorBoundaryProps {
  children: ReactNode
}

/**
 * Route-aware boundary. `resetKey` clears a previous error when the location
 * changes (browser back/forward or a link) without remounting the surrounding
 * layout, and "Go home" both resets the boundary and navigates without a full
 * reload.
 */
export function RouteErrorBoundary({ children }: RouteErrorBoundaryProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()

  return (
    <AppErrorBoundary
      resetKey={`${location.pathname}${location.search}`}
      scope={location.pathname}
      userId={user?._id ?? null}
      fallback={({ error, reset }) => (
        <ErrorFallback
          error={error}
          onRetry={reset}
          onGoHome={() => {
            reset()
            navigate('/', { replace: true })
          }}
        />
      )}
    >
      {children}
    </AppErrorBoundary>
  )
}
