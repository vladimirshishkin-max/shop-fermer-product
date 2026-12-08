import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { imageUrl, PLACEHOLDER, money, packLabel } from '../utils.js';
import { useShop } from '../context/Shop.jsx';

// Фото товара. Если файла нет — показываем заглушку
export function Photo({ product }) {
  const [src, setSrc] = useState(imageUrl(product));
  useEffect(() => { setSrc(imageUrl(product)); }, [product.id, product.image_url]);
  return <div className="img"><img src={src} alt={product.name} onError={() => setSrc(PLACEHOLDER)} /></div>;
}

export const Loading = () => <p className="note">Загрузка…</p>;

export function ErrorNote({ message, onRetry }) {
  return (
    <div className="note">
      <p className="error">{message}</p>
      {onRetry && <button className="btn btn-green" onClick={onRetry}>Повторить</button>}
    </div>
  );
}

export const Empty = ({ title, to, cta }) => (
  <div className="note">
    <h3>{title}</h3>
    {to && <Link className="btn" to={to}>{cta}</Link>}
  </div>
);

export function ProductCard({ product: p }) {
  const { addToCart, favs, toggleFav } = useShop();
  const isFav = favs.has(p.id);
  return (
    <div className="card">
      <Link to={'/product/' + p.id}><Photo product={p} /></Link>
      <div className="card-body">
        <p className="category">{p.category_name}</p>
        <h3><Link to={'/product/' + p.id}>{p.name}</Link></h3>
        <p className="weight">{packLabel(p)}</p>
        <p className="price">{money(p.price)} <span className="muted small">/ {packLabel(p)}</span></p>
        <button className="btn btn-small" disabled={p.stock < 1} onClick={() => addToCart(p.id)}>
          {p.stock < 1 ? 'Нет в наличии' : 'В корзину'}
        </button>
        <button className={'btn btn-small btn-outline' + (isFav ? ' on' : '')} onClick={() => toggleFav(p.id)}>
          {isFav ? 'В избранном' : 'В избранное'}
        </button>
      </div>
    </div>
  );
}
