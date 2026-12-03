import { Suspense } from "react"
import { createBrowserRouter, Navigate, Outlet, ScrollRestoration } from "react-router-dom"
import Home from "@/pages/Home"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { SiteLayout } from "@/components/site-layout"
import { RouteErrorBoundary } from "@/components/RouteErrorBoundary"
import { RouteFallback } from "@/components/RouteFallback"
import { RouteSeo } from "@/components/RouteSeo"
import { VercelAnalytics } from "@/components/VercelAnalytics"
import {
  AboutUs,
  Accessibility,
  AdminDashboard,
  AdminDashboardOverview,
  AdminLogin,
  AllRestaurants,
  AnalyticsView,
  Blog,
  Careers,
  Cart,
  Checkout,
  Contact,
  CookiePolicy,
  DashboardOverview,
  FAQs,
  ForgotPassword,
  LiveOrders,
  Login,
  MenuEditor,
  Menus,
  NotFound,
  OrderHistory,
  OrderManagement,
  Orders,
  PrivacyPolicy,
  Register,
  ResetPassword,
  RestaurantDashboard,
  RestaurantForgotPassword,
  RestaurantLogin,
  RestaurantManagement,
  RestaurantPublic,
  RestaurantRegister,
  RestaurantResetPassword,
  SafetyConcerns,
  Settings,
  SettingsView,
  Support,
  TermsOfService,
  UserDashboard,
  UserManagement,
} from "./lazy-routes"

export const router = createBrowserRouter([
  {
    element: (
      <RouteErrorBoundary>
        <RouteSeo />
        <VercelAnalytics />
        <Suspense fallback={<RouteFallback />}>
          <ScrollRestoration />
          <Outlet />
        </Suspense>
      </RouteErrorBoundary>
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
            id: "/reset-password/:token",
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
            id: "/restaurant/reset-password/:token",
            element: <RestaurantResetPassword />,
          },
          {
            path: "admin/login",
            element: <AdminLogin />,
          },
          {
            path: "restaurant/:id",
            id: "/restaurant/:id",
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
            id: "/*",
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
          {
            path: "*",
            id: "/admin/dashboard/*",
            element: <Navigate to="/admin/dashboard" replace />,
          },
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
          {
            path: "*",
            id: "/restaurant/dashboard/*",
            element: <Navigate to="/restaurant/dashboard" replace />,
          },
        ],
      },
      {
        path: "/restaurant-dashboard",
        element: <Navigate to="/restaurant/dashboard" replace />,
      },
    ],
  },
])
