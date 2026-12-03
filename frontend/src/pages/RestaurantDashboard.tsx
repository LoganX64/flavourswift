import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from "@/components/ui/sidebar";
import { RestaurantSidebar } from "../components/restaurant/RestaurantSidebar";
import { RouteErrorBoundary } from "@/components/RouteErrorBoundary";
import { MotionReveal } from "@/components/MotionReveal";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { getSidebarDefaultOpen } from "@/utils/sidebar-state";
import { Toaster } from "@/components/ui/sonner";
import {
  LayoutDashboardIcon,
  ShoppingBagIcon,
  UtensilsIcon,
  HistoryIcon,
  Settings2Icon,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const mobileNavItems = [
  {
    to: "/restaurant/dashboard",
    label: "Dashboard",
    icon: LayoutDashboardIcon,
    end: true,
  },
  {
    to: "/restaurant/dashboard/orders",
    label: "Orders",
    icon: ShoppingBagIcon,
    end: false,
  },
  {
    to: "/restaurant/dashboard/menu",
    label: "Menu",
    icon: UtensilsIcon,
    end: false,
  },
  {
    to: "/restaurant/dashboard/history",
    label: "History",
    icon: HistoryIcon,
    end: false,
  },
  {
    to: "/restaurant/dashboard/settings",
    label: "Settings",
    icon: Settings2Icon,
    end: false,
  },
];

const sectionTitles: Record<string, string> = {
  "/restaurant/dashboard": "Dashboard",
  "/restaurant/dashboard/orders": "Live Orders",
  "/restaurant/dashboard/menu": "Menu Editor",
  "/restaurant/dashboard/history": "Order History",
  "/restaurant/dashboard/settings": "Settings",
};

export default function RestaurantDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  const currentSection = sectionTitles[location.pathname] ?? "Dashboard";

  const handleQuickCreate = () => {
    navigate("/restaurant/dashboard/menu?create=1");
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/restaurant/login", { replace: true });
    } catch (error) {
      console.error("Failed to logout", error);
    }
  };

  return (
    <SidebarProvider defaultOpen={getSidebarDefaultOpen()}>
      <div className="flex min-h-screen w-full bg-background">
        <Toaster position="top-center" />

        <RestaurantSidebar
          onQuickCreate={handleQuickCreate}
          onLogout={handleLogout}
        />

        <SidebarInset className="flex flex-col flex-1 w-full pb-16 md:pb-0 overflow-x-hidden">
          {/* ── Top Header ─────────────────────────────────────── */}
          <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b bg-background px-4 lg:px-6">
            <SidebarTrigger className="-ml-1" />
            <span className="relative flex h-14 items-center text-sm font-semibold text-foreground">
              {currentSection}
              <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
            </span>

            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="size-9 rounded-full"
                onClick={() => navigate("/restaurant/dashboard/settings")}
                title="Go to Settings"
              >
                <Settings2Icon className="size-4" />
              </Button>
            </div>
          </header>

          {/* ── Main Content ───────────────────────────────────── */}
          <main className="flex-1 p-4 lg:p-6">
            <div className="max-w-350 mx-auto w-full">
              <MotionReveal
                key={location.pathname}
                y={14}
                duration={0.34}
                amount={0.02}
              >
                <RouteErrorBoundary>
                  <Outlet />
                </RouteErrorBoundary>
              </MotionReveal>
            </div>
          </main>
        </SidebarInset>

        {/* ── Mobile Bottom Navbar ──────────────────────────────── */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t bg-background flex items-center h-16 z-50">
          {mobileNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center justify-center flex-1 h-full gap-0.5 transition-colors",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )
              }
            >
              <item.icon className="size-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </SidebarProvider>
  );
}
