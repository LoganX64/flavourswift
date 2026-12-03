import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { RouteErrorBoundary } from "@/components/RouteErrorBoundary";
import { MotionReveal } from "@/components/MotionReveal";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { getSidebarDefaultOpen } from "@/utils/sidebar-state";
import { Toaster } from "@/components/ui/sonner";
import {
  LayoutDashboardIcon,
  Settings2Icon,
  ShoppingBagIcon,
  StoreIcon,
  UsersIcon,
} from "lucide-react";

const mobileNavItems = [
  {
    to: "/admin/dashboard",
    label: "Dashboard",
    icon: LayoutDashboardIcon,
    end: true,
  },
  {
    to: "/admin/dashboard/restaurants",
    label: "Restaurants",
    icon: StoreIcon,
    end: false,
  },
  {
    to: "/admin/dashboard/orders",
    label: "Orders",
    icon: ShoppingBagIcon,
    end: false,
  },
  {
    to: "/admin/dashboard/users",
    label: "Users",
    icon: UsersIcon,
    end: false,
  },
  {
    to: "/admin/dashboard/settings",
    label: "Settings",
    icon: Settings2Icon,
    end: false,
  },
];

const sectionTitles: Record<string, string> = {
  "/admin/dashboard": "Dashboard",
  "/admin/dashboard/restaurants": "Restaurants",
  "/admin/dashboard/orders": "Orders",
  "/admin/dashboard/users": "Users",
  "/admin/dashboard/analytics": "Analytics",
  "/admin/dashboard/settings": "Settings",
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  const currentSection = sectionTitles[location.pathname] ?? "Dashboard";

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <SidebarProvider defaultOpen={getSidebarDefaultOpen()}>
      <div className="flex min-h-screen w-full bg-background">
        <Toaster position="top-center" />

        <AdminSidebar onLogout={handleLogout} />

        <SidebarInset className="flex w-full flex-1 flex-col overflow-x-hidden pb-16 md:pb-0">
          <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b bg-background px-4 lg:px-6">
            <SidebarTrigger className="-ml-1" />
            <span className="relative flex h-14 items-center text-sm font-semibold text-foreground">
              {currentSection}
              <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
            </span>
          </header>

          <main className="flex-1 p-4 lg:p-6">
            <div className="mx-auto w-full max-w-350">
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

        <nav className="fixed inset-x-0 bottom-0 z-50 flex h-16 items-center border-t bg-background md:hidden">
          {mobileNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex h-full flex-1 flex-col items-center justify-center gap-0.5 transition-colors",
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
