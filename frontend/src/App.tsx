import { RouterProvider } from 'react-router-dom'
import { router } from './routes'
import { TooltipProvider } from "@/components/ui/tooltip"
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <TooltipProvider>
          <RouterProvider router={router} />
        </TooltipProvider>
      </CartProvider>
    </AuthProvider>
  )
}

export default App
