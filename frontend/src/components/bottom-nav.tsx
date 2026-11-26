import { Link, useLocation } from "react-router-dom"
import { Home, LayoutGrid, ShoppingCart, User } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCart } from "@/hooks/useCart"

const navItems = [
  { label: "Home",       icon: Home,         path: "/" },
  { label: "Categories", icon: LayoutGrid,   path: "/menus" },
  { label: "Cart",       icon: ShoppingCart, path: "/cart" },
  { label: "Profile",    icon: User,         path: "/profile" },
]

export function BottomNav() {
  const location = useLocation()
  const { itemCount } = useCart()

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur border-t h-16 flex items-center justify-around px-2">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path
        const isCart = item.path === "/cart"
        return (
          <Link
            key={item.label}
            to={item.path}
            className={cn(
              "flex flex-col items-center justify-center gap-1 w-full h-full transition-colors",
              isActive ? "text-primary" : "text-muted-foreground hover:text-primary"
            )}
          >
            <span className="relative">
              <item.icon className={cn("size-5", isActive && "fill-current")} />
              {isCart && itemCount > 0 ? (
                <span className="absolute -right-2 -top-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                  {itemCount}
                </span>
              ) : null}
            </span>
            <span className="text-[10px] font-medium">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
