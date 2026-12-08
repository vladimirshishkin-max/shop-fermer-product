import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from './Auth.jsx';
import { useToast } from './Toast.jsx';
import { readJSON, writeJSON, round2 } from '../utils.js';

const Ctx = createContext(null);
export const useShop = () => useContext(Ctx);

const GUEST_CART = 'guest_cart';
const GUEST_FAVS = 'guest_favs';

/**
 * Каталог + корзина + избранное.
 * Гость: корзина и избранное лежат в localStorage (переживают закрытие окна).
 * Авторизованный: всё хранится на сервере; при входе гостевые данные переносятся в аккаунт.
 */
export function ShopProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ok | error
  const [error, setError] = useState('');
  const [cart, setCart] = useState(() => readJSON(GUEST_CART, {}));       // { productId: quantity }
  const [favs, setFavs] = useState(() => new Set(readJSON(GUEST_FAVS, [])));

  const loadCatalog = useCallback(() => {
    setStatus('loading');
    Promise.all([api('/products'), api('/categories')])
      .then(([p, c]) => { setProducts(p); setCategories(c); setStatus('ok'); })
      .catch((e) => { setError(e.message); setStatus('error'); });
  }, []);
  useEffect(loadCatalog, [loadCatalog]);

  const byId = useMemo(() => {
    const m = {};
    products.forEach((p) => { m[p.id] = p; });
    return m;
  }, [products]);

  // синхронизация при входе / выходе
  const userId = user ? user.id : null;
  useEffect(() => {
    let off = false;
    (async () => {
      if (!userId) {
        setCart(readJSON(GUEST_CART, {}));
        setFavs(new Set(readJSON(GUEST_FAVS, [])));
        return;
      }
      const gc = readJSON(GUEST_CART, {});
      const gf = readJSON(GUEST_FAVS, []);
      for (const id of Object.keys(gc)) {
        try { await api('/cart/items', { method: 'POST', body: { product_id: Number(id), quantity: gc[id] } }); } catch (e) { /* нет в наличии */ }
      }
      for (const id of gf) {
        try { await api('/favorites/' + id, { method: 'POST' }); } catch (e) { /* скрыт */ }
      }
      localStorage.removeItem(GUEST_CART);
      localStorage.removeItem(GUEST_FAVS);
      try {
        const [c, f] = await Promise.all([api('/cart'), api('/favorites')]);
        if (off) return;
        const m = {};
        c.items.forEach((i) => { m[i.product_id] = i.quantity; });
        setCart(m);
        setFavs(new Set(f.map((i) => i.product_id)));
      } catch (e) { /* ignore */ }
    })();
    return () => { off = true; };
  }, [userId]);

  const persistGuest = (next) => { writeJSON(GUEST_CART, next); };

  // ---------- корзина ----------
  const setQty = useCallback(async (pid, qty) => {
    const p = byId[pid];
    if (!p) return false;
    if (qty > p.stock) { toast('Доступно только ' + p.stock + ' шт. — «' + p.name + '»', 'error'); return false; }
    const next = Object.assign({}, cart);
    if (qty < 1) delete next[pid]; else next[pid] = qty;
    try {
      if (user) {
        if (qty < 1) await api('/cart/items/' + pid, { method: 'DELETE' });
        else if (cart[pid]) await api('/cart/items/' + pid, { method: 'PUT', body: { quantity: qty } });
        else await api('/cart/items', { method: 'POST', body: { product_id: pid, quantity: qty } });
      } else persistGuest(next);
      setCart(next);
      return true;
    } catch (e) { toast(e.message, 'error'); return false; }
  }, [cart, user, byId, toast]);

  const addToCart = useCallback(async (pid, qty = 1) => {
    const ok = await setQty(pid, (cart[pid] || 0) + qty);
    if (ok && byId[pid]) toast('«' + byId[pid].name + '» добавлен в корзину', 'success');
    return ok;
  }, [cart, setQty, byId, toast]);

  const clearCart = useCallback(async () => {
    try {
      if (user) await api('/cart', { method: 'DELETE' });
      else persistGuest({});
      setCart({});
    } catch (e) { toast(e.message, 'error'); }
  }, [user, toast]);

  // после оформления заказа сервер сам очищает корзину — сбрасываем только локальное состояние
  const resetCart = useCallback(() => setCart({}), []);

  // ---------- избранное ----------
  const toggleFav = useCallback(async (pid) => {
    const has = favs.has(pid);
    const next = new Set(favs);
    if (has) next.delete(pid); else next.add(pid);
    try {
      if (user) await api('/favorites/' + pid, { method: has ? 'DELETE' : 'POST' });
      else writeJSON(GUEST_FAVS, Array.from(next));
      setFavs(next);
      toast(has ? 'Убрано из избранного' : 'Добавлено в избранное');
    } catch (e) { toast(e.message, 'error'); }
  }, [favs, user, toast]);

  // ---------- производные данные ----------
  const lines = useMemo(() => Object.keys(cart)
    .map((id) => ({ product: byId[id], quantity: cart[id] }))
    .filter((l) => l.product)
    .map((l) => Object.assign(l, { total: round2(l.product.price * l.quantity) })), [cart, byId]);
  const cartCount = lines.reduce((s, l) => s + l.quantity, 0);
  const cartTotal = round2(lines.reduce((s, l) => s + l.total, 0));

  const value = {
    products, categories, byId, status, error, reload: loadCatalog,
    cart, lines, cartCount, cartTotal, setQty, addToCart, clearCart, resetCart,
    favs, toggleFav,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
