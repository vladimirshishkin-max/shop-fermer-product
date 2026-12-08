import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useShop } from '../context/Shop.jsx';
import { Photo, Loading, ErrorNote } from '../components/Common.jsx';
import { money, num, packLabel, plural } from '../utils.js';

export default function Product() {
  const { id } = useParams();
  const { addToCart, favs, toggleFav } = useShop();
  const [p, setP] = useState(null);
  const [error, setError] = useState('');
  const [qty, setQty] = useState('1');

  useEffect(() => {
    setP(null); setError(''); setQty('1');
    api('/products/' + id).then(setP).catch((e) => setError(e.status === 404 ? 'Такого товара нет.' : e.message));
  }, [id]);

  if (error) return <><ErrorNote message={error} /><p className="note"><Link to="/catalog">← В каталог</Link></p></>;
  if (!p) return <Loading />;

  const isFav = favs.has(p.id);
  const has = p.proteins != null && p.fats != null && p.carbs != null;
  const kcal = has ? Math.round(p.proteins * 4 + p.fats * 9 + p.carbs * 4) : null;
  const count = Math.max(1, Math.floor(Number(qty)) || 1);

  return (
    <>
      <p className="breadcrumbs"><Link to="/catalog">Каталог</Link> / <Link to={'/catalog?category=' + p.category_id}>{p.category_name}</Link></p>

      <div className="product">
        <Photo product={p} />
        <div>
          <h2>{p.name}</h2>
          <p className="big-price">{money(p.price)} <span className="muted small">за {packLabel(p)}</span></p>
          {p.description && <p>{p.description}</p>}

          {p.stock < 1 ? <p className="error">Нет в наличии</p> : (
            <div className="buy-row">
              <label>Количество
                <input type="number" min="1" max={p.stock} value={qty} onChange={(e) => setQty(e.target.value)} />
              </label>
              <button className="btn" onClick={() => addToCart(p.id, count)}>Добавить в корзину</button>
              <button className={'btn btn-outline' + (isFav ? ' on' : '')} onClick={() => toggleFav(p.id)}>{isFav ? 'В избранном' : 'В избранное'}</button>
            </div>
          )}
          {p.stock < 1 && <button className={'btn btn-outline' + (isFav ? ' on' : '')} onClick={() => toggleFav(p.id)}>{isFav ? 'В избранном' : 'В избранное'}</button>}

          <table className="specs">
            <tbody>
              <tr><th>Вес / объём</th><td>{packLabel(p)}</td></tr>
              <tr><th>Срок годности</th><td>{p.shelf_life_days ? p.shelf_life_days + ' ' + plural(p.shelf_life_days, ['сутки', 'суток', 'суток']) : 'не указан'}</td></tr>
              <tr><th>Состав</th><td>{p.composition || 'не указан'}</td></tr>
            </tbody>
          </table>

          {has && (
            <>
              <p className="muted small">Пищевая ценность на 100 г (БЖУ)</p>
              <div className="nutrition">
                <div><b>{num(p.proteins)}</b> белки, г</div>
                <div><b>{num(p.fats)}</b> жиры, г</div>
                <div><b>{num(p.carbs)}</b> углеводы, г</div>
                <div><b>{kcal}</b> ккал</div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
