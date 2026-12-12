import React, { useState } from 'react';
import AdminProducts from './AdminProducts.jsx';
import { AdminRefs } from './AdminRefs.jsx';

// Вкладки панели: [ключ, подпись]
const TABS = [
  ['products', 'Товары'],
  ['categories', 'Категории'],
  ['farms', 'Фермы'],
  ['units', 'Единицы измерения'],
  ['zones', 'Зоны доставки'],
  ['streets', 'Улицы'],
];

export default function Admin() {
  const [tab, setTab] = useState('products');

  return (
    <>
      <h2>Панель администратора</h2>

      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {/* key заставляет React создать вкладку заново при переключении (сбрасывается форма) */}
      {tab === 'products' ? <AdminProducts /> : <AdminRefs key={tab} kind={tab} />}
    </>
  );
}
