import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ToastProvider } from './context/Toast.jsx';
import { AuthProvider } from './context/Auth.jsx';
import { ShopProvider } from './context/Shop.jsx';

import './css/common.css';
import './css/index.css';
import './css/catalog.css';
import './css/product.css';
import './css/cart.css';
import './css/checkout.css';
import './css/favorites.css';
import './css/account.css';
import './css/order.css';
import './css/about.css';
import './css/delivery.css';
import './css/admin.css';

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <ToastProvider>
      <AuthProvider>
        <ShopProvider>
          <App />
        </ShopProvider>
      </AuthProvider>
    </ToastProvider>
  </BrowserRouter>
);
