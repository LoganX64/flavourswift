import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { BottomNav } from '@/components/bottom-nav';
import { RouteErrorBoundary } from '@/components/RouteErrorBoundary';
import { Toaster } from '@/components/ui/sonner';

export function SiteLayout() {
  const { pathname } = useLocation();
  // Pages ending in a cream promo/showcase band run straight into the footer
  // (which already adds mobile bottom-nav clearance), so they opt out of main pb-16.
  const hasSeamlessFooter = pathname === '/' || pathname === '/about';

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main
        className={
          hasSeamlessFooter
            ? 'flex flex-1 flex-col'
            : 'flex flex-1 flex-col pb-16 md:pb-0'
        }
      >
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
