import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  ReceiptText,
  Settings,
  ShoppingCart,
  Store,
  UserCircle,
  UserPlus,
  UtensilsCrossed,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";

function getInitials(name?: string) {
  if (!name) return "FS";

  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

const ROLE_LABELS = {
  customer: "Customer",
  restaurantOwner: "Partner",
  admin: "Admin",
} as const;

interface ProfileMenuLinkProps {
  to: string;
  icon: LucideIcon;
  label: string;
  badge?: number;
}

/** Account row for the desktop profile dropdown. */
function ProfileMenuLink({
  to,
  icon: Icon,
  label,
  badge,
}: ProfileMenuLinkProps) {
  return (
    <DropdownMenuItem
      asChild
      className="group/item cursor-pointer gap-3 rounded-xl px-2.5 py-2 text-sm font-bold text-foreground/80 transition-none! hover:bg-primary/5! hover:text-primary! focus:bg-primary/5! focus:text-primary! focus:**:text-primary!"
    >
      <Link
        to={to}
        className="flex flex-1 items-center gap-3 rounded-xl text-inherit group-hover/item:text-primary! group-focus/item:text-primary!"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary! transition-none group-hover/item:bg-primary/15 group-focus/item:bg-primary/15">
          <Icon className="size-4.5" />
        </span>
        <span className="flex-1 truncate">{label}</span>
        {badge && badge > 0 ? (
          <span className="flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-black text-primary-foreground">
            {badge}
          </span>
        ) : null}
      </Link>
    </DropdownMenuItem>
  );
}

interface DrawerLinkProps {
  to: string;
  icon: LucideIcon;
  label: string;
  badge?: number;
  end?: boolean;
  onClick: () => void;
}

/** Large-touch-target nav row with active route styling for the mobile drawer. */
function DrawerLink({
  to,
  icon: Icon,
  label,
  badge,
  end,
  onClick,
}: DrawerLinkProps) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          "group flex min-h-11 items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-bold transition-colors",
          isActive
            ? "bg-primary/10 text-primary"
            : "text-foreground/80 hover:bg-muted hover:text-foreground",
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted text-muted-foreground group-hover:bg-background group-hover:text-foreground",
            )}
          >
            <Icon className="size-4.5" />
          </span>
          <span className="flex-1 truncate">{label}</span>
          {badge && badge > 0 ? (
            <span className="flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-black text-primary-foreground">
              {badge}
            </span>
          ) : null}
        </>
      )}
    </NavLink>
  );
}

export function Navbar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, isAuthenticated, role, logout } = useAuth();
  const { itemCount } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const isHome = pathname === "/";
  const isAbout = pathname === "/about";
  const overHero = (isHome || isAbout) && !scrolled;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  const dashboardPath =
    role === "admin"
      ? "/admin/dashboard"
      : role === "restaurantOwner"
        ? "/restaurant/dashboard"
        : "/profile";
  const settingsPath =
    role === "admin"
      ? "/admin/dashboard/settings"
      : "/restaurant/dashboard/settings";

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleMobileLogout = async () => {
    setMobileMenuOpen(false);
    await handleLogout();
  };

  const cartLink = (
    <Link to="/cart">
      <ShoppingCart className="size-5" />
      {itemCount > 0 && (
        <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
          {itemCount}
        </span>
      )}
      <span className="sr-only">Cart</span>
    </Link>
  );

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full transition-colors duration-300",
        overHero
          ? isHome
            ? "bg-background md:bg-transparent"
            : "bg-transparent"
          : "bg-background"
      )}
    >
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-8">
        {/* Logo - Left */}
        <div className="flex items-center gap-2">
          <Link to="/" className="flex items-center gap-2">
            <UtensilsCrossed className="size-6 text-primary" />
            <span className="text-2xl font-bold font-heading tracking-tight text-[#F97316]">
              FlavorSwift
            </span>
          </Link>
        </div>

        {/* Right Section: Desktop Menu & Mobile Sandwich */}
        <div className="flex items-center gap-2">
          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild className="relative">
              {cartLink}
            </Button>

            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  {isAuthenticated ? (
                    <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-[11px] font-extrabold text-primary ring-1 ring-primary/15">
                      {user?.profileImage ? (
                        <img
                          src={user.profileImage}
                          alt=""
                          className="size-full object-cover"
                        />
                      ) : (
                        getInitials(user?.name)
                      )}
                    </span>
                  ) : (
                    <UserCircle className="size-6" />
                  )}
                  <span className="sr-only">Profile Menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-80 rounded-2xl border border-border/60 p-0 shadow-xl ring-1 ring-foreground/5"
              >
                {/* Account header */}
                <div className="border-b border-border/60 bg-linear-to-brrom-primary/10 via-primary/5 to-background px-4 py-4">
                  {isAuthenticated ? (
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-extrabold text-primary ring-1 ring-primary/15">
                        {user?.profileImage ? (
                          <img
                            src={user.profileImage}
                            alt=""
                            className="size-full object-cover"
                          />
                        ) : (
                          getInitials(user?.name)
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-extrabold text-foreground">
                          {user?.name ?? "Welcome back"}
                        </p>
                        <p className="truncate text-[11px] font-semibold text-muted-foreground">
                          {user?.email}
                        </p>
                      </div>
                      {role && role !== "customer" ? (
                        <span className="shrink-0 rounded-full bg-primary/10 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-primary">
                          {ROLE_LABELS[role]}
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/15">
                        <UserCircle className="size-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-foreground">
                          Welcome to FlavorSwift
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold leading-relaxed text-muted-foreground">
                          Sign in to view your orders and favorites.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Account links */}
                <div className="p-2">
                  <DropdownMenuLabel className="px-2.5 pb-1 pt-1 text-[10px] font-black uppercase tracking-[0.16em] text-muted-foreground/70">
                    {isAuthenticated ? "Your account" : "Account"}
                  </DropdownMenuLabel>

                  {isAuthenticated ? (
                    role === "customer" ? (
                      <>
                        <ProfileMenuLink
                          to="/profile"
                          icon={UserCircle}
                          label="Profile"
                        />
                        <ProfileMenuLink
                          to="/orders"
                          icon={ReceiptText}
                          label="My orders"
                        />
                        <ProfileMenuLink
                          to="/profile?tab=addresses"
                          icon={MapPin}
                          label="Saved addresses"
                        />
                      </>
                    ) : (
                      <>
                        <ProfileMenuLink
                          to={dashboardPath}
                          icon={LayoutDashboard}
                          label="Dashboard"
                        />
                        <ProfileMenuLink
                          to={settingsPath}
                          icon={Settings}
                          label="Settings"
                        />
                      </>
                    )
                  ) : (
                    <>
                      <ProfileMenuLink
                        to="/login"
                        icon={LogIn}
                        label="Log in"
                      />
                      <ProfileMenuLink
                        to="/register"
                        icon={UserPlus}
                        label="Create account"
                      />
                    </>
                  )}
                </div>

                {/* Partner CTA */}
                {role !== "restaurantOwner" && role !== "admin" ? (
                  <div className="px-2 pb-2">
                    <DropdownMenuItem
                      asChild
                      className="cursor-pointer p-0 transition-none! hover:bg-primary/90! hover:text-primary-foreground! focus:bg-primary/90! focus:text-primary-foreground! focus:**:text-primary-foreground!"
                    >
                      <Link
                        to="/restaurant/register"
                        className="group flex items-center gap-3 rounded-xl bg-primary px-3 py-2.5 text-primary-foreground shadow-sm shadow-primary/20 transition-none! hover:bg-primary/90! hover:text-primary-foreground! focus:bg-primary/90! focus:text-primary-foreground! focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                          <UtensilsCrossed className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[9px] font-black uppercase tracking-[0.16em] text-primary-foreground/75">
                            For restaurants
                          </span>
                          <span className="block text-xs font-extrabold">
                            Become a partner
                          </span>
                        </span>
                        <ArrowUpRight className="size-4 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </Link>
                    </DropdownMenuItem>
                  </div>
                ) : null}

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-border/60 bg-muted/30 px-4 py-2.5">
                  <DropdownMenuItem
                    asChild
                    className="h-auto cursor-pointer px-0 py-1 text-[11px] font-bold text-muted-foreground focus:bg-transparent focus:text-primary"
                  >
                    <Link to="/support">Help &amp; support</Link>
                  </DropdownMenuItem>

                  {isAuthenticated ? (
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => void handleLogout()}
                      className="h-auto cursor-pointer gap-1.5 px-0 py-1 text-[11px] font-bold focus:bg-transparent"
                    >
                      <LogOut className="size-3.5" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  ) : (
                    <span className="text-[10px] font-semibold text-muted-foreground/60">
                      FlavorSwift
                    </span>
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Mobile Profile & Sandwich - Right */}
          <div className="md:hidden flex items-center gap-1">
            <Button variant="ghost" size="icon" asChild className="relative">
              {cartLink}
            </Button>

            <Button variant="ghost" size="icon" asChild>
              <Link to="/profile">
                {isAuthenticated ? (
                  <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-[10px] font-extrabold text-primary ring-1 ring-primary/15">
                    {user?.profileImage ? (
                      <img
                        src={user.profileImage}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      getInitials(user?.name)
                    )}
                  </span>
                ) : (
                  <UserCircle className="size-6" />
                )}
                <span className="sr-only">Profile</span>
              </Link>
            </Button>

            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="size-6" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-[88vw] max-w-90 gap-0 p-0"
              >
                <SheetHeader className="sr-only">
                  <SheetTitle>Navigation menu</SheetTitle>
                  <SheetDescription>
                    Browse restaurants and dishes, manage your account, or
                    become a partner.
                  </SheetDescription>
                </SheetHeader>

                <div className="flex h-full min-h-0 flex-col">
                  {/* Brand */}
                  <div className="border-b border-border/60 bg-linear-to-br from-primary/10 via-primary/5 to-background px-5 py-4">
                    <div className="flex items-center gap-2.5 pr-12">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/20">
                        <UtensilsCrossed className="size-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-heading text-lg font-extrabold leading-none tracking-tight text-[#F97316]">
                          FlavorSwift
                        </p>
                        <p className="mt-1 text-[9px] font-black uppercase tracking-[0.16em] text-muted-foreground/70">
                          Good food, delivered
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Navigation */}
                  <div className="flex-1 overflow-y-auto px-4 py-5">
                    <p className="px-2.5 text-[10px] font-black uppercase tracking-[0.16em] text-muted-foreground/70">
                      Browse
                    </p>
                    <nav className="mt-2 flex flex-col gap-0.5">
                      <DrawerLink
                        to="/"
                        end
                        icon={Home}
                        label="Home"
                        onClick={closeMobileMenu}
                      />
                      <DrawerLink
                        to="/restaurants"
                        icon={Store}
                        label="All restaurants"
                        onClick={closeMobileMenu}
                      />
                      <DrawerLink
                        to="/menus"
                        icon={UtensilsCrossed}
                        label="Browse dishes"
                        onClick={closeMobileMenu}
                      />
                    </nav>

                    {isAuthenticated ? (
                      <>
                        <p className="mt-6 px-2.5 text-[10px] font-black uppercase tracking-[0.16em] text-muted-foreground/70">
                          Your account
                        </p>
                        <nav className="mt-2 flex flex-col gap-0.5">
                          {role === "customer" ? (
                            <>
                              <DrawerLink
                                to="/profile"
                                icon={UserCircle}
                                label="Profile"
                                onClick={closeMobileMenu}
                              />
                              <DrawerLink
                                to="/orders"
                                icon={ReceiptText}
                                label="My orders"
                                onClick={closeMobileMenu}
                              />
                              <DrawerLink
                                to="/profile?tab=addresses"
                                icon={MapPin}
                                label="Saved addresses"
                                onClick={closeMobileMenu}
                              />
                            </>
                          ) : (
                            <>
                              <DrawerLink
                                to={dashboardPath}
                                icon={LayoutDashboard}
                                label="Dashboard"
                                onClick={closeMobileMenu}
                              />
                              <DrawerLink
                                to={settingsPath}
                                icon={Settings}
                                label="Settings"
                                onClick={closeMobileMenu}
                              />
                            </>
                          )}
                        </nav>
                      </>
                    ) : (
                      <>
                        <p className="mt-6 px-2.5 text-[10px] font-black uppercase tracking-[0.16em] text-muted-foreground/70">
                          Account
                        </p>
                        <nav className="mt-2 flex flex-col gap-0.5">
                          <DrawerLink
                            to="/login"
                            icon={LogIn}
                            label="Log in"
                            onClick={closeMobileMenu}
                          />
                          <DrawerLink
                            to="/register"
                            icon={UserPlus}
                            label="Create account"
                            onClick={closeMobileMenu}
                          />
                        </nav>
                      </>
                    )}
                  </div>

                  {/* Partner CTA + utility row */}
                  <div className="border-t border-border/60 bg-muted/30 p-4">
                    {role !== "restaurantOwner" && role !== "admin" ? (
                      <Link
                        to="/restaurant/register"
                        onClick={closeMobileMenu}
                        className="group block rounded-2xl bg-primary p-4 text-primary-foreground shadow-sm shadow-primary/20 transition-colors hover:bg-primary/90"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-[9px] font-black uppercase tracking-[0.16em] text-primary-foreground/75">
                              For restaurants
                            </p>
                            <p className="mt-1 text-sm font-extrabold">
                              Become a partner
                            </p>
                            <p className="mt-0.5 text-[11px] font-semibold text-primary-foreground/80">
                              Reach more hungry customers in your area.
                            </p>
                          </div>
                          <ArrowUpRight className="size-5 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        </div>
                      </Link>
                    ) : null}

                    <div
                      className={cn(
                        "flex items-center justify-between px-1",
                        role !== "restaurantOwner" &&
                          role !== "admin" &&
                          "mt-3",
                      )}
                    >
                      <Link
                        to="/support"
                        onClick={closeMobileMenu}
                        className="text-[11px] font-bold text-muted-foreground transition-colors hover:text-primary"
                      >
                        Help &amp; support
                      </Link>
                      {isAuthenticated ? (
                        <button
                          type="button"
                          onClick={handleMobileLogout}
                          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-destructive transition-colors hover:text-destructive/80"
                        >
                          <LogOut className="size-3.5" />
                          Log out
                        </button>
                      ) : (
                        <span className="text-[10px] font-semibold text-muted-foreground/60">
                          FlavorSwift
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
