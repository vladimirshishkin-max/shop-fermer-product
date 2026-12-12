import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { Loading } from './components/Common.jsx';
import { useAuth } from './context/Auth.jsx';
import Home from './pages/Home.jsx';
import Catalog from './pages/Catalog.jsx';
import Product from './pages/Product.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Favorites from './pages/Favorites.jsx';
import Account from './pages/Account.jsx';
import OrderStatus from './pages/OrderStatus.jsx';
import Admin from './pages/Admin.jsx';
import { About, Delivery } from './pages/Info.jsx';

function Protected({ children }) {
  const { user, ready } = useAuth();
  const { pathname } = useLocation();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to={'/account?next=' + encodeURIComponent(pathname)} replace />;
  return children;
}

// Страница только для администратора (настоящая защита на сервере, здесь только удобство)
function AdminOnly({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to="/account?next=/admin" replace />;
  if (user.role !== 'admin') return <h2>Доступ запрещён</h2>;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="catalog" element={<Catalog />} />
        <Route path="product/:id" element={<Product />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Protected><Checkout /></Protected>} />
        <Route path="favorites" element={<Favorites />} />
        <Route path="account" element={<Account />} />
        <Route path="orders/:id" element={<Protected><OrderStatus /></Protected>} />
        <Route path="about" element={<About />} />
        <Route path="delivery" element={<Delivery />} />
        <Route path="admin" element={<AdminOnly><Admin /></AdminOnly>} />
        <Route path="*" element={<h2>Страница не найдена</h2>} />
      </Route>
    </Routes>
  );
}
