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
  ActivityIcon,
  UtensilsCrossedIcon,
  HistoryIcon,
  Settings2Icon,
  LogOutIcon,
  PlusIcon,
  CommandIcon,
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
  const location = useLocation()

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="h-16 flex flex-row items-center gap-2 px-4 border-b">
        <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <CommandIcon className="size-4" />
        </div>
        <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
          <span className="truncate font-semibold">Restaurant Portal</span>
          <span className="truncate text-xs text-muted-foreground">Partner Dashboard</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu className="p-2">
          <SidebarMenuItem className="mb-2 group-data-[collapsible=icon]:hidden px-2">
            <SidebarMenuButton asChild>
              <NavLink to="/" className="gap-3 font-medium text-primary hover:text-primary h-9 rounded-md px-3">
                <HomeIcon className="size-4" />
                <span>Back to Home</span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem className="mb-2 group-data-[collapsible=icon]:hidden px-2">
             <Button
                onClick={() => {
                  onQuickCreate?.()
                  setOpenMobile(false)
                }}
                className="w-full justify-start gap-2 h-9 rounded-md shadow-sm"
              >
                <PlusIcon className="size-4" />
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
                  className="gap-3 h-9 rounded-md px-3 transition-all data-[active=true]:bg-primary/10 data-[active=true]:text-primary"
                >
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setOpenMobile(false)}
                  >
                    <item.icon className="size-4" />
                    <span className="font-medium group-data-[collapsible=icon]:hidden">{item.title}</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="p-4 border-t">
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
              <span className="font-medium group-data-[collapsible=icon]:hidden">Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
