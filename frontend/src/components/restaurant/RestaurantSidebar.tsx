import * as React from "react"
import { NavLink, useLocation } from "react-router-dom"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useSidebar } from "@/components/ui/sidebar-context"
import { useAuth } from "@/hooks/useAuth"
import { getInitials } from "@/utils/initials"
import {
  LayoutDashboardIcon,
  ActivityIcon,
  UtensilsCrossedIcon,
  HistoryIcon,
  Settings2Icon,
  LogOutIcon,
  PlusIcon,
  HomeIcon
} from "lucide-react"
import { Button } from "@/components/ui/button"

const navItems = [
  {
    title: "Dashboard",
    to: "/restaurant/dashboard",
    end: true,
    icon: LayoutDashboardIcon,
  },
  {
    title: "Live Orders",
    to: "/restaurant/dashboard/orders",
    end: false,
    icon: ActivityIcon,
  },
  {
    title: "Menu Editor",
    to: "/restaurant/dashboard/menu",
    end: false,
    icon: UtensilsCrossedIcon,
  },
  {
    title: "Order History",
    to: "/restaurant/dashboard/history",
    end: false,
    icon: HistoryIcon,
  },
  {
    title: "Settings",
    to: "/restaurant/dashboard/settings",
    end: false,
    icon: Settings2Icon,
  },
]

interface RestaurantSidebarProps extends React.ComponentProps<typeof Sidebar> {
  onQuickCreate?: () => void
  onLogout?: () => void
}

export function RestaurantSidebar({ onQuickCreate, onLogout, ...props }: RestaurantSidebarProps) {
  const { setOpenMobile } = useSidebar()
  const { user } = useAuth()
  const location = useLocation()

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="px-4 pb-4 pt-5 group-data-[collapsible=icon]:p-2">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary text-xs font-bold text-primary-foreground group-data-[collapsible=icon]:size-8">
            {user?.profileImage ? (
              <img
                src={user.profileImage}
                alt={user.name}
                className="size-full object-cover"
              />
            ) : (
              getInitials(user?.name, "R")
            )}
          </div>
          <span className="truncate font-heading text-lg font-extrabold tracking-tight group-data-[collapsible=icon]:hidden">
            Partner Portal
          </span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-2">
        <SidebarMenu className="gap-0.5">
          <SidebarMenuItem className="mb-3 group-data-[collapsible=icon]:hidden">
            <SidebarMenuButton
              asChild
              className="h-10 gap-3 rounded-lg px-3 font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary data-active:bg-transparent data-active:font-medium data-active:text-muted-foreground"
            >
              <NavLink to="/" onClick={() => setOpenMobile(false)}>
                <HomeIcon className="size-4.5" />
                <span>Back to Home</span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem className="mb-3 group-data-[collapsible=icon]:hidden">
            <Button
              onClick={() => {
                onQuickCreate?.()
                setOpenMobile(false)
              }}
              className="h-10 w-full justify-start gap-2 rounded-lg font-semibold shadow-none"
            >
              <PlusIcon className="size-4.5" />
              <span>Quick Create</span>
            </Button>
          </SidebarMenuItem>
          {navItems.map((item) => {
            const isActive = item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to)

            return (
              <SidebarMenuItem key={item.to}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive}
                  tooltip={item.title}
                  className="h-10 gap-3 rounded-lg px-3 font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary data-[active=true]:bg-primary/10 data-[active=true]:font-semibold data-[active=true]:text-primary data-[active=true]:hover:bg-primary/15"
                >
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setOpenMobile(false)}
                  >
                    <item.icon className="size-4.5" />
                    <span className="group-data-[collapsible=icon]:hidden">{item.title}</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="border-t border-border/60 p-4 group-data-[collapsible=icon]:p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              type="button"
              onClick={() => {
                setOpenMobile(false)
                onLogout?.()
              }}
              className="h-10 gap-3 rounded-lg px-3 font-semibold text-primary hover:bg-primary/10 hover:text-primary"
            >
              <LogOutIcon className="size-4.5" />
              <span className="group-data-[collapsible=icon]:hidden">Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
