import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ProductProvider } from './context/ProductContext.jsx'; // <-- 1. IMPORT

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <ProductProvider> { /* <-- 2. WRAP CartProvider */ }
        <CartProvider>
          <App />
        </CartProvider>
      </ProductProvider> { /* <-- 3. CLOSE ProductProvider */ }
    </AuthProvider>
  </StrictMode>,
);