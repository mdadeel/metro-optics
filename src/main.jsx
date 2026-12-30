import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import App from './App.jsx'
// Tailwind (preflight + utilities) must load BEFORE custom styles so the
// design tokens and page CSS can override it where needed
import './styles/tailwind.css'
import './index.css'
import './styles/accessibility.css'
import { ThemeProvider } from './components/ThemeProvider'
import { SiteSettingsProvider } from './context/SiteSettingsContext'
import { ProductProvider } from './context/ProductContext'
import { CartProvider } from './context/CartContext'
import { OrderProvider } from './context/OrderContext'
import { AuthProvider } from './context/AuthContext'
import { WishlistProvider } from './context/WishlistContext'
import { useAuthStore } from './stores/useAuthStore'

// Read Firebase's persisted session into the auth store before the first
// render. Without this the store stays at `loading: true` in live mode, so
// /profile, /admin and /dashboard never leave their spinner and signed-in
// users look signed out after a reload.
useAuthStore.getState().initAuth()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <ThemeProvider>
          <AuthProvider>
            <SiteSettingsProvider>
              <ProductProvider>
                <CartProvider>
                  <WishlistProvider>
                    <OrderProvider>
                      <App />
                    </OrderProvider>
                  </WishlistProvider>
                </CartProvider>
              </ProductProvider>
            </SiteSettingsProvider>
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>,
)
