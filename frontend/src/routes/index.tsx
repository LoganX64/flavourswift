import { createBrowserRouter } from "react-router-dom"
import { Navigate } from "react-router-dom"
import Home from "@/pages/Home"
import Login from "@/pages/Login"
import Register from "@/pages/Register"
import Menus from "@/pages/Menus"
import Cart from "@/pages/Cart"
import Checkout from "@/pages/Checkout"
import Orders from "@/pages/Orders"
import AdminDashboard from "@/pages/AdminDashboard"
import { UserDashboard } from "@/pages/UserDashboard"
import RestaurantDashboard from "@/pages/RestaurantDashboard"
import { DashboardOverview } from "@/components/restaurant/DashboardOverview"
import { DashboardOverview as AdminDashboardOverview } from "@/components/admin/DashboardOverview"
import { RestaurantManagement } from "@/components/admin/RestaurantManagement"
import { OrderManagement } from "@/components/admin/OrderManagement"
import { UserManagement } from "@/components/admin/UserManagement"
import { AnalyticsView } from "@/components/admin/AnalyticsView"
import { SettingsView } from "@/components/admin/SettingsView"
import { LiveOrders } from "@/components/restaurant/LiveOrders"
import { MenuEditor } from "@/components/restaurant/MenuEditor"
import { OrderHistory } from "@/components/restaurant/OrderHistory"
import { Settings } from "@/components/restaurant/Settings"
import RestaurantLogin from "@/pages/RestaurantLogin"
import RestaurantRegister from "@/pages/RestaurantRegister"
import AdminLogin from "@/pages/AdminLogin"
import RestaurantPublic from "@/pages/RestaurantPublic"
import AllRestaurants from "@/pages/AllRestaurants"
import NotFound from "@/pages/NotFound"
import ForgotPassword from "@/pages/ForgotPassword"
import ResetPassword from "@/pages/ResetPassword"
import RestaurantForgotPassword from "@/pages/RestaurantForgotPassword"
import RestaurantResetPassword from "@/pages/RestaurantResetPassword"
import { 
  AboutUs, Careers, Contact, Blog, Support, SafetyConcerns, FAQs, 
  PrivacyPolicy, TermsOfService, CookiePolicy, Accessibility 
} from "@/pages/InfoPages"

import { Outlet, ScrollRestoration } from "react-router-dom"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { SiteLayout } from "@/components/site-layout"

export const router = createBrowserRouter([
  {
    element: (
      <>
        <ScrollRestoration />
        <Outlet />
      </>
    ),
    children: [
      {
        path: "/",
        element: <SiteLayout />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "login",
        element: <Login />,
      },
      {
        path: "register",
        element: <Register />,
      },
      {
        path: "forgot-password",
        element: <ForgotPassword />,
      },
      {
        path: "reset-password/:token",
        element: <ResetPassword />,
      },
      {
        path: "restaurant/login",
        element: <RestaurantLogin />,
      },
      {
        path: "restaurant/register",
        element: <RestaurantRegister />,
      },
      {
        path: "restaurant/forgot-password",
        element: <RestaurantForgotPassword />,
      },
      {
        path: "restaurant/reset-password/:token",
        element: <RestaurantResetPassword />,
      },
      {
        path: "admin/login",
        element: <AdminLogin />,
      },
      {
        path: "restaurant/:id",
        element: <RestaurantPublic />,
      },
      {
        path: "restaurants",
        element: <AllRestaurants />,
      },
      {
        path: "menus",
        element: <Menus />,
      },
      {
        path: "cart",
        element: (
          <ProtectedRoute allowedRoles={['customer']} allowGuests>
            <Cart />
          </ProtectedRoute>
        ),
      },
      {
        path: "checkout",
        element: (
          <ProtectedRoute allowedRoles={['customer']}>
            <Checkout />
          </ProtectedRoute>
        ),
      },
      {
        path: "orders",
        element: (
          <ProtectedRoute allowedRoles={['customer']}>
            <Orders />
          </ProtectedRoute>
        ),
      },
      {
        path: "about",
        element: <AboutUs />,
      },
      {
        path: "careers",
        element: <Careers />,
      },
      {
        path: "contact",
        element: <Contact />,
      },
      {
        path: "blog",
        element: <Blog />,
      },
      {
        path: "support",
        element: <Support />,
      },
      {
        path: "safety",
        element: <SafetyConcerns />,
      },
      {
        path: "faq",
        element: <FAQs />,
      },
      {
        path: "privacy",
        element: <PrivacyPolicy />,
      },
      {
        path: "terms",
        element: <TermsOfService />,
      },
      {
        path: "cookies",
        element: <CookiePolicy />,
      },
      {
        path: "accessibility",
        element: <Accessibility />,
      },
      {
        path: "*",
        element: <NotFound />,
      },
    ],
  },
  // ── Dashboard routes — outside Layout (no site Navbar / BottomNav) ──
  {
    path: "/profile",
    element: (
      <ProtectedRoute allowedRoles={['customer']}>
        <UserDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: "/user-dashboard",
    element: (
      <ProtectedRoute allowedRoles={['customer']}>
        <UserDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: "/admin/dashboard",
    element: (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminDashboard />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <AdminDashboardOverview /> },
      { path: "restaurants", element: <RestaurantManagement /> },
      { path: "orders", element: <OrderManagement /> },
      { path: "users", element: <UserManagement /> },
      { path: "analytics", element: <AnalyticsView /> },
      { path: "settings", element: <SettingsView /> },
      { path: "*", element: <Navigate to="/admin/dashboard" replace /> },
    ],
  },
  {
    path: "/admin-dashboard",
    element: <Navigate to="/admin/dashboard" replace />,
  },
  {
    path: "/restaurant/dashboard",
    element: (
      <ProtectedRoute allowedRoles={['restaurantOwner']}>
        <RestaurantDashboard />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardOverview /> },
      { path: "orders", element: <LiveOrders /> },
      { path: "menu", element: <MenuEditor /> },
      { path: "history", element: <OrderHistory /> },
      { path: "settings", element: <Settings /> },
      { path: "*", element: <Navigate to="/restaurant/dashboard" replace /> },
    ],
  },
  {
    path: "/restaurant-dashboard",
    element: <Navigate to="/restaurant/dashboard" replace />,
  },
    ],
  }
])

