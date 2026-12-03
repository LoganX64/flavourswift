import { useState, useEffect, useContext } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from "@/components/ui/sidebar";
import { UserSidebar } from "@/components/user/UserSidebar";
import { OrderHistory } from "@/components/user/OrderHistory";
import { SavedAddresses } from "@/components/user/SavedAddresses";
import { PaymentMethods } from "@/components/user/PaymentMethods";
import { Notifications } from "@/components/user/Notifications";
import { SecurityTab } from "@/components/user/SecurityTab";
import { DashboardOverview } from "@/components/user/DashboardOverview";
import { AuthContext } from "@/context/auth-context";
import { getSidebarDefaultOpen } from "@/utils/sidebar-state";
import { Toaster } from "@/components/ui/sonner";
import { MotionReveal } from "@/components/MotionReveal";
import {
  UserIcon,
  ShoppingBagIcon,
  CreditCardIcon,
  LockIcon,
} from "lucide-react";

const mobileNavItems = [
  { id: "personal", label: "Profile", icon: UserIcon },
  { id: "orders", label: "Orders", icon: ShoppingBagIcon },
  { id: "payment", label: "Payment", icon: CreditCardIcon },
  { id: "security", label: "Security", icon: LockIcon },
];

const tabLabels: Record<string, string> = {
  personal: "Personal Info",
  orders: "Order History",
  addresses: "Saved Addresses",
  payment: "Payment Methods",
  notifications: "Notifications",
  security: "Security",
};

export function UserDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabFromUrl = searchParams.get("tab") || "personal";
  const [activeTab, setActiveTab] = useState(tabFromUrl);
  const navigate = useNavigate();
  const auth = useContext(AuthContext);

  useEffect(() => {
    setSearchParams({ tab: activeTab }, { replace: true });
  }, [activeTab, setSearchParams]);

  const handleLogout = async () => {
    if (auth) {
      await auth.logout();
      navigate("/login", { replace: true });
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case "personal":
        return <DashboardOverview onTabChange={setActiveTab} />;
      case "orders":
        return <OrderHistory />;
      case "addresses":
        return <SavedAddresses />;
      case "payment":
        return <PaymentMethods />;
      case "notifications":
        return <Notifications />;
      case "security":
        return <SecurityTab />;
      default:
        return <DashboardOverview onTabChange={setActiveTab} />;
    }
  };

  return (
    <SidebarProvider defaultOpen={getSidebarDefaultOpen()}>
      <div className="flex min-h-screen w-full bg-muted/30">
        {/* ── Sidebar ── */}
        <UserSidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onLogout={handleLogout}
        />

        <SidebarInset className="flex flex-col flex-1 w-full pb-16 md:pb-0 overflow-x-hidden">
          {/* ── Top Header ── */}
          <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-background px-4 lg:px-6 sticky top-0 z-30">
            <SidebarTrigger className="-ml-1" />
            <span className="relative flex h-14 items-center text-sm font-semibold text-foreground">
              {tabLabels[activeTab] ?? "My Account"}
              <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
            </span>
          </header>

          {/* ── Main Content ── */}
          <main className="flex-1 p-4 lg:p-6">
            <div className="max-w-350 mx-auto w-full">
              <MotionReveal y={12} className="hidden md:block mb-6">
                <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
                  User Dashboard
                </h1>
                <p className="mt-1.5 text-muted-foreground">
                  Manage your account, orders, and preferences.
                </p>
              </MotionReveal>
              <MotionReveal key={activeTab} y={14} duration={0.34} amount={0.02}>
                {renderContent()}
              </MotionReveal>
            </div>
          </main>
        </SidebarInset>

        {/* ── Mobile Bottom Navbar ── */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t bg-background z-50 flex items-center h-16">
          {mobileNavItems.map((item) => (
            <button
              key={item.id}
              id={`user-nav-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "flex flex-col items-center justify-center flex-1 h-full gap-0.5 transition-colors",
                activeTab === item.id
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <item.icon className="size-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
      <Toaster position="top-center" />
    </SidebarProvider>
  );
}
