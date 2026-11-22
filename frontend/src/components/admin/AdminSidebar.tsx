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
  useSidebar,
} from "@/components/ui/sidebar"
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
  const location = useLocation()

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="flex flex-col gap-2 border-b p-4">
        <div className="flex items-center gap-2 px-2">
          <div className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-md font-bold">
            OF
          </div>
          <div className="grid text-left text-sm leading-tight">
            <span className="font-semibold">Admin Portal</span>
            <span className="text-xs text-muted-foreground">Platform Control</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu className="p-2">
          <SidebarMenuItem className="mb-2 px-2">
            <SidebarMenuButton asChild>
              <NavLink
                to="/"
                className="gap-3 font-medium text-primary hover:text-primary"
                onClick={() => setOpenMobile(false)}
              >
                <HomeIcon className="size-4" />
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
                  className="gap-3 h-9 rounded-md px-3 transition-all data-[active=true]:bg-primary/10 data-[active=true]:text-primary"
                >
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setOpenMobile(false)}
                  >
                    <item.icon className="size-4" />
                    <span className="font-medium">{item.title}</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="border-t p-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              type="button"
              onClick={() => {
                setOpenMobile(false)
                onLogout?.()
              }}
              className="gap-3 text-destructive hover:text-destructive hover:bg-destructive/5 rounded-md px-3 h-9"
            >
              <LogOutIcon className="size-4" />
              <span className="font-medium">Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
