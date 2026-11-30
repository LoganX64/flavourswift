import { lazy } from "react"

// Route-level code splitting. Each page/dashboard becomes its own chunk and is
// fetched on navigation; shared UI, contexts and hooks are hoisted into common
// chunks by Vite. The landing page (Home) stays eager in routes/index.tsx so the
// first paint does not wait on a chunk. Keeping the lazy components in this
// module satisfies the react-refresh rule (this file only exports components).

export const Login = lazy(() => import("@/pages/Login"))
export const Register = lazy(() => import("@/pages/Register"))
export const Menus = lazy(() => import("@/pages/Menus"))
export const Cart = lazy(() => import("@/pages/Cart"))
export const Checkout = lazy(() => import("@/pages/Checkout"))
export const Orders = lazy(() => import("@/pages/Orders"))
export const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"))
export const UserDashboard = lazy(() =>
  import("@/pages/UserDashboard").then((module) => ({ default: module.UserDashboard })),
)
export const RestaurantDashboard = lazy(() => import("@/pages/RestaurantDashboard"))
export const RestaurantLogin = lazy(() => import("@/pages/RestaurantLogin"))
export const RestaurantRegister = lazy(() => import("@/pages/RestaurantRegister"))
export const AdminLogin = lazy(() => import("@/pages/AdminLogin"))
export const RestaurantPublic = lazy(() => import("@/pages/RestaurantPublic"))
export const AllRestaurants = lazy(() => import("@/pages/AllRestaurants"))
export const NotFound = lazy(() => import("@/pages/NotFound"))
export const ForgotPassword = lazy(() => import("@/pages/ForgotPassword"))
export const ResetPassword = lazy(() => import("@/pages/ResetPassword"))
export const RestaurantForgotPassword = lazy(() => import("@/pages/RestaurantForgotPassword"))
export const RestaurantResetPassword = lazy(() => import("@/pages/RestaurantResetPassword"))

const infoPages = () => import("@/pages/InfoPages")
export const AboutUs = lazy(() => infoPages().then((module) => ({ default: module.AboutUs })))
export const Careers = lazy(() => infoPages().then((module) => ({ default: module.Careers })))
export const Contact = lazy(() => infoPages().then((module) => ({ default: module.Contact })))
export const Blog = lazy(() => infoPages().then((module) => ({ default: module.Blog })))
export const Support = lazy(() => infoPages().then((module) => ({ default: module.Support })))
export const SafetyConcerns = lazy(() =>
  infoPages().then((module) => ({ default: module.SafetyConcerns })),
)
export const FAQs = lazy(() => infoPages().then((module) => ({ default: module.FAQs })))
export const PrivacyPolicy = lazy(() =>
  infoPages().then((module) => ({ default: module.PrivacyPolicy })),
)
export const TermsOfService = lazy(() =>
  infoPages().then((module) => ({ default: module.TermsOfService })),
)
export const CookiePolicy = lazy(() =>
  infoPages().then((module) => ({ default: module.CookiePolicy })),
)
export const Accessibility = lazy(() =>
  infoPages().then((module) => ({ default: module.Accessibility })),
)

export const AdminDashboardOverview = lazy(() =>
  import("@/components/admin/DashboardOverview").then((module) => ({
    default: module.DashboardOverview,
  })),
)
export const RestaurantManagement = lazy(() =>
  import("@/components/admin/RestaurantManagement").then((module) => ({
    default: module.RestaurantManagement,
  })),
)
export const OrderManagement = lazy(() =>
  import("@/components/admin/OrderManagement").then((module) => ({
    default: module.OrderManagement,
  })),
)
export const UserManagement = lazy(() =>
  import("@/components/admin/UserManagement").then((module) => ({
    default: module.UserManagement,
  })),
)
export const AnalyticsView = lazy(() =>
  import("@/components/admin/AnalyticsView").then((module) => ({
    default: module.AnalyticsView,
  })),
)
export const SettingsView = lazy(() =>
  import("@/components/admin/SettingsView").then((module) => ({
    default: module.SettingsView,
  })),
)

export const DashboardOverview = lazy(() =>
  import("@/components/restaurant/DashboardOverview").then((module) => ({
    default: module.DashboardOverview,
  })),
)
export const LiveOrders = lazy(() =>
  import("@/components/restaurant/LiveOrders").then((module) => ({ default: module.LiveOrders })),
)
export const MenuEditor = lazy(() =>
  import("@/components/restaurant/MenuEditor").then((module) => ({ default: module.MenuEditor })),
)
export const OrderHistory = lazy(() =>
  import("@/components/restaurant/OrderHistory").then((module) => ({
    default: module.OrderHistory,
  })),
)
export const Settings = lazy(() =>
  import("@/components/restaurant/Settings").then((module) => ({ default: module.Settings })),
)
