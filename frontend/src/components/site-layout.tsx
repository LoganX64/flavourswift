import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { BottomNav } from '@/components/bottom-nav';
import { RouteErrorBoundary } from '@/components/RouteErrorBoundary';
import { Toaster } from '@/components/ui/sonner';

export function SiteLayout() {
  const { pathname } = useLocation();
  // The home page ends in the app promo band, which must run straight into the
  // footer, so it opts out of the mobile bottom spacing.
  const isHome = pathname === '/';

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className={isHome ? 'flex-1' : 'flex-1 pb-16 md:pb-0'}>
        <RouteErrorBoundary>
          <Outlet />
        </RouteErrorBoundary>
      </main>
      <Footer />
      <BottomNav />
      <Toaster position="top-center" />
    </div>
  );
}
