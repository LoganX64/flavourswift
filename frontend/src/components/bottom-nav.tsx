import { Link, useLocation } from "react-router-dom"
import { Home, LayoutGrid, ShoppingCart, User } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/useAuth"

const navItems = [
  { label: "Home",       icon: Home,         path: "/" },
  { label: "Categories", icon: LayoutGrid,   path: "/menus" },
  { label: "Cart",       icon: ShoppingCart, path: "/cart" },
  { label: "Profile",    icon: User,         path: "/profile" },
]

export function BottomNav() {
  const location = useLocation()
  const { isAuthenticated } = useAuth()

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur border-t h-16 flex items-center justify-around px-2">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path
        const isCart = item.path === "/cart"
        const to = isCart && !isAuthenticated ? "/login" : item.path
        return (
          <Link
            key={item.label}
            to={to}
            state={isCart && !isAuthenticated ? { from: { pathname: "/cart" } } : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-1 w-full h-full transition-colors",
              isActive ? "text-primary" : "text-muted-foreground hover:text-primary"
            )}
          >
            <item.icon className={cn("size-5", isActive && "fill-current")} />
            <span className="text-[10px] font-medium">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
