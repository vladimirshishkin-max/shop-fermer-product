import React, { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useShop } from '../context/Shop.jsx';
import { useAuth } from '../context/Auth.jsx';
import { SHOP_NAME } from '../utils.js';

export default function Layout() {
  const { cartCount, favs } = useShop();
  const { user } = useAuth();
  const { pathname } = useLocation();
  
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <Link className="logo" to="/">{SHOP_NAME}</Link>
          <nav>
            <NavLink to="/catalog">Каталог</NavLink>
            <NavLink to="/about">О магазине</NavLink>
            <NavLink to="/delivery">Доставка</NavLink>
            <NavLink to="/favorites">Избранное ({favs.size})</NavLink>
            <NavLink to="/cart">Корзина ({cartCount})</NavLink>
            <NavLink to="/account">{user ? user.full_name.split(' ')[0] : 'Войти'}</NavLink>
            {user && user.role === 'admin' && <NavLink to="/admin">Админка</NavLink>}
          </nav>
        </div>
      </header>

      <main>
        <div className="container">
          <Outlet />
        </div>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <div>
            <p className="logo">{SHOP_NAME}</p>
            <p>Свежие мясные и молочные продукты с доставкой по городу.</p>
          </div>
          <div>
            <Link to="/catalog">Каталог</Link>
            <Link to="/about">О магазине</Link>
            <Link to="/delivery">Доставка</Link>
          </div>
          <div>
            <a href="tel:+78000000000">8 800 000-00-00</a>
            <a href="mailto:hello@farm-near.example">hello@farm-near.example</a>
          </div>
        </div>
      </footer>
    </>
  );
}
