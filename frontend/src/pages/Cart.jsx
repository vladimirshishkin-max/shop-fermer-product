import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/Shop.jsx';
import { useAuth } from '../context/Auth.jsx';
import { useToast } from '../context/Toast.jsx';
import { Empty, Loading } from '../components/Common.jsx';
import { money, packLabel } from '../utils.js';

export default function Cart() {
  const { lines, cartTotal, setQty, clearCart, status } = useShop();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  if (status === 'loading') return <Loading />;
  if (lines.length === 0) return <><h2>Корзина</h2><Empty title="В корзине пока пусто" to="/catalog" cta="Перейти в каталог" /></>;

  const checkout = () => {
    if (!user) toast('Войдите или зарегистрируйтесь, чтобы оформить заказ');
    navigate('/checkout');
  };

  return (
    <>
      <h2>Корзина</h2>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Товар</th><th>Цена за единицу</th><th>Количество</th><th>Сумма</th><th></th></tr>
          </thead>
          <tbody>
            {lines.map(({ product: p, quantity, total }) => (
              <tr key={p.id}>
                <td><Link to={'/product/' + p.id}>{p.name}</Link><br /><span className="muted small">{packLabel(p)}</span></td>
                <td>{money(p.price)}</td>
                <td>
                  <input type="number" min="1" max={p.stock} value={quantity}
                    onChange={(e) => { const v = Math.floor(Number(e.target.value)); if (v >= 1) setQty(p.id, v); }} />
                </td>
                <td>{money(total)}</td>
                <td className="actions"><button className="btn btn-small btn-outline" onClick={() => setQty(p.id, 0)}>Удалить</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="cart-bottom">
        <button className="btn btn-outline" onClick={clearCart}>Очистить корзину</button>
        <div className="cart-total">
          Итого: {money(cartTotal)}
          <button className="btn" onClick={checkout}>Оформить заказ</button>
        </div>
      </div>
    </>
  );
}
