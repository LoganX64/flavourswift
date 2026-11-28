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
  ShoppingBagIcon,
  StoreIcon,
  UsersIcon,
  ChartBarIcon,
  Settings2Icon,
  LogOutIcon,
  HomeIcon,
} from "lucide-react"

const navItems = [
  {
    title: "Dashboard",
    to: "/admin/dashboard",
    end: true,
    icon: LayoutDashboardIcon,
  },
  {
    title: "Restaurants",
    to: "/admin/dashboard/restaurants",
    end: false,
    icon: StoreIcon,
  },
  {
    title: "Orders",
    to: "/admin/dashboard/orders",
    end: false,
    icon: ShoppingBagIcon,
  },
  {
    title: "Users",
    to: "/admin/dashboard/users",
    end: false,
    icon: UsersIcon,
  },
  {
    title: "Analytics",
    to: "/admin/dashboard/analytics",
    end: false,
    icon: ChartBarIcon,
  },
  {
    title: "Settings",
    to: "/admin/dashboard/settings",
    end: false,
    icon: Settings2Icon,
  },
]

interface AdminSidebarProps extends React.ComponentProps<typeof Sidebar> {
  onLogout?: () => void
}

export function AdminSidebar({ onLogout, ...props }: AdminSidebarProps) {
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
              getInitials(user?.name, "A")
            )}
          </div>
          <span className="truncate font-heading text-lg font-extrabold tracking-tight group-data-[collapsible=icon]:hidden">
            Admin Panel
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
                    <span className="group-data-[collapsible=icon]:hidden">
                      {item.title}
                    </span>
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
              <span className="group-data-[collapsible=icon]:hidden">
                Logout
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
