import React from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/Shop.jsx';
import { Empty, Loading } from '../components/Common.jsx';
import { money, packLabel } from '../utils.js';

export default function Favorites() {
  const { products, favs, toggleFav, addToCart, status } = useShop();
  if (status === 'loading') return <Loading />;
  const list = products.filter((p) => favs.has(p.id));

  return (
    <>
      <h2>Избранное</h2>
      {list.length === 0
        ? <Empty title="В избранном пока ничего нет" to="/catalog" cta="Перейти в каталог" />
        : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Товар</th><th>Цена</th><th></th></tr></thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td><Link to={'/product/' + p.id}>{p.name}</Link><br /><span className="muted small">{packLabel(p)}</span></td>
                    <td>{money(p.price)}</td>
                    <td className="actions">
                      <button className="btn btn-small" disabled={p.stock < 1} onClick={() => addToCart(p.id)}>{p.stock < 1 ? 'Нет в наличии' : 'Добавить в корзину'}</button>
                      <button className="btn btn-small btn-outline" onClick={() => toggleFav(p.id)}>Удалить</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </>
  );
}
