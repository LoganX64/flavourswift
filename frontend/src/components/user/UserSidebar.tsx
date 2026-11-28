import * as React from "react"
import { Link } from "react-router-dom"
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
  UserIcon,
  ShoppingBagIcon,
  MapPinIcon,
  CreditCardIcon,
  BellIcon,
  LockIcon,
  LogOutIcon,
  HomeIcon,
} from "lucide-react"

const navItems = [
  { title: "Personal Info",    id: "personal",      icon: UserIcon },
  { title: "Order History",    id: "orders",         icon: ShoppingBagIcon },
  { title: "Saved Addresses",  id: "addresses",      icon: MapPinIcon },
  { title: "Payment Methods",  id: "payment",        icon: CreditCardIcon },
  { title: "Notifications",    id: "notifications",  icon: BellIcon },
  { title: "Security",         id: "security",       icon: LockIcon },
]

interface UserSidebarProps extends React.ComponentProps<typeof Sidebar> {
  activeTab: string
  setActiveTab: (tab: string) => void
  onLogout?: () => void
}

export function UserSidebar({ activeTab, setActiveTab, onLogout, ...props }: UserSidebarProps) {
  const { setOpenMobile } = useSidebar()
  const { user } = useAuth()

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
              getInitials(user?.name)
            )}
          </div>
          <span className="truncate font-heading text-lg font-extrabold tracking-tight group-data-[collapsible=icon]:hidden">
            My Account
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
              <Link to="/" onClick={() => setOpenMobile(false)}>
                <HomeIcon className="size-4.5" />
                <span>Back to Home</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          {navItems.map((item) => (
            <SidebarMenuItem key={item.id}>
              <SidebarMenuButton
                isActive={activeTab === item.id}
                tooltip={item.title}
                onClick={() => { setActiveTab(item.id); setOpenMobile(false) }}
                className="h-10 gap-3 rounded-lg px-3 font-medium text-muted-foreground hover:bg-primary/10 hover:text-primary data-[active=true]:bg-primary/10 data-[active=true]:font-semibold data-[active=true]:text-primary data-[active=true]:hover:bg-primary/15"
              >
                <item.icon className="size-4.5" />
                <span className="group-data-[collapsible=icon]:hidden">{item.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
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
