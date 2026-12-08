import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useShop } from '../context/Shop.jsx';
import { ProductCard } from '../components/Common.jsx';
import { SHOP_NAME } from '../utils.js';

export default function Home() {
  const { products, categories } = useShop();
  const [zones, setZones] = useState([]);
  useEffect(() => { api('/delivery-zones').then(setZones).catch(() => {}); }, []);

  const popular = products.filter((p) => p.stock > 0).slice(0, 4);

  return (
    <>
      <div className="hero">
        <div>
          <h1>{SHOP_NAME}</h1>
          <p className="lead">Свежие мясные и молочные продукты: говядина, курица, кролик, свинина, колбасы, молочная продукция, сыр и яйца. Выбирайте на сайте — курьер привезёт заказ домой.</p>
          <Link className="btn" to="/catalog">Перейти в каталог</Link>
        </div>
        <div className="delivery-info">
          <h3>Доставка по городу</h3>
          <ul>
            {zones.map((z) => <li key={z.id}><strong>{z.name}</strong> — {z.conditions}</li>)}
          </ul>
          <Link to="/delivery" style={{ color: '#F5F1E8' }}>Подробнее о доставке</Link>
        </div>
      </div>

      <div className="section">
        <h2>Категории</h2>
        <div className="categories">
          {categories.map((c) => <Link key={c.id} to={'/catalog?category=' + c.id}>{c.name}</Link>)}
        </div>
      </div>

      <div className="section">
        <h2>Популярное</h2>
        <div className="cards">{popular.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </div>
    </>
  );
}
