import { RouterProvider } from 'react-router-dom'
import { router } from './routes'
import { TooltipProvider } from "@/components/ui/tooltip"
import { AppErrorBoundary } from './components/AppErrorBoundary'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'

function App() {
  return (
    <AppErrorBoundary scope="app-root">
      <AuthProvider>
        <CartProvider>
          <TooltipProvider>
            <RouterProvider router={router} />
          </TooltipProvider>
        </CartProvider>
      </AuthProvider>
    </AppErrorBoundary>
  )
}

export default App
