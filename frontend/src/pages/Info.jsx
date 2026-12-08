import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useShop } from '../context/Shop.jsx';
import { SHOP_NAME } from '../utils.js';

export function About() {
  const { categories, products } = useShop();
  return (
    <div className="text">
      <h2>О магазине</h2>
      <p className="lead">«{SHOP_NAME}» — магазин свежих мясных и молочных продуктов с доставкой по городу. Вы выбираете товары на сайте, а курьер привозит заказ по вашему адресу. Срок годности указан на карточке каждого товара.</p>

      <h3>Ассортимент</h3>
      <ul className="assortment">
        {categories.map((c) => (
          <li key={c.id}>
            <strong>{c.name}</strong>
            {products.filter((p) => p.category_id === c.id).map((p) => p.name).join(', ')}
          </li>
        ))}
      </ul>

      <Link className="btn" to="/catalog">Выбрать продукты</Link>
    </div>
  );
}

const HOURS = [['Понедельник – пятница', '9:00 – 20:00'], ['Суббота', '10:00 – 18:00'], ['Воскресенье', '10:00 – 16:00']];

export function Delivery() {
  const [zones, setZones] = useState([]);
  const [streets, setStreets] = useState([]);
  useEffect(() => {
    api('/delivery-zones').then(setZones).catch(() => {});
    api('/streets').then(setStreets).catch(() => {});
  }, []);

  return (
    <div className="text">
      <h2>Доставка</h2>

      <h3>График работы</h3>
      <table className="hours">
        <tbody>{HOURS.map(([day, time]) => <tr key={day}><td>{day}</td><td>{time}</td></tr>)}</tbody>
      </table>

      <h3>Зоны доставки</h3>
      {zones.map((z) => (
        <div className="zone" key={z.id}>
          <strong>{z.name}</strong>
          <span className="time">{z.conditions}</span>
          <p className="muted small">{streets.filter((s) => s.zone_id === z.id).map((s) => s.name).join(', ')}</p>
        </div>
      ))}

      <h3>Условия доставки</h3>
      <ul className="conditions">
        <li>Заказы принимаются круглосуточно.</li>
        <li>Оплата курьеру при получении.</li>
        <li>Курьер позвонит перед доставкой.</li>
      </ul>

      <h3>Контакты</h3>
      <p>
        <a href="tel:+78000000000">8 800 000-00-00</a><br />
        <a href="mailto:hello@farm-near.example">hello@farm-near.example</a>
      </p>
    </div>
  );
}
