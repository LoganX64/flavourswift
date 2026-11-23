import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

interface CatalogOrderCtaProps {
  className?: string;
}

/**
 * Transitional catalog CTA (feature 27). Ordering is not wired yet:
 * guests are sent to sign in with a return path, authenticated users see an
 * honestly disabled control. Feature 28 replaces this with the real cart.
 */
export function CatalogOrderCta({ className }: CatalogOrderCtaProps) {
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return (
      <Button
        type="button"
        size="sm"
        disabled
        title="Ordering will return with the new cart and checkout experience."
        className={className}
      >
        Ordering is being upgraded
      </Button>
    );
  }

  return (
    <Button asChild size="sm" className={className}>
      <Link to="/login" state={{ from: location }}>
        Sign in to order
      </Link>
    </Button>
  );
}
