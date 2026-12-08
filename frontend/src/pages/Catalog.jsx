import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useShop } from '../context/Shop.jsx';
import { ProductCard, Loading, ErrorNote } from '../components/Common.jsx';

export default function Catalog() {
  const { products, categories, status, error, reload } = useShop();
  const [params, setParams] = useSearchParams();
  const search = params.get('q') || '';
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'name';

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };

  const list = useMemo(() => {
    const s = search.trim().toLowerCase();
    const result = products.filter((p) =>
      (!category || String(p.category_id) === category) &&
      (!s || p.name.toLowerCase().indexOf(s) !== -1));
    const sorters = {
      name: (a, b) => a.name.localeCompare(b.name, 'ru'),
      'name-desc': (a, b) => b.name.localeCompare(a.name, 'ru'),
      price: (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
    };
    return result.slice().sort(sorters[sort] || sorters.name);
  }, [products, search, category, sort]);

  return (
    <>
      <h2>Каталог</h2>

      <form className="filters" onSubmit={(e) => e.preventDefault()}>
        <input type="search" placeholder="Поиск по названию" value={search} onChange={(e) => setParam('q', e.target.value)} />
        <select value={sort} onChange={(e) => setParam('sort', e.target.value === 'name' ? '' : e.target.value)}>
          <option value="name">По алфавиту А–Я</option>
          <option value="name-desc">По алфавиту Я–А</option>
          <option value="price">Сначала дешевле</option>
          <option value="price-desc">Сначала дороже</option>
        </select>
      </form>

      <div className="categories">
        <Link to="/catalog" className={!category ? 'active' : ''}>Все</Link>
        {categories.map((c) => (
          <Link key={c.id} to={'/catalog?category=' + c.id} className={String(c.id) === category ? 'active' : ''}>{c.name}</Link>
        ))}
      </div>

      {status === 'loading' && <Loading />}
      {status === 'error' && <ErrorNote message={error} onRetry={reload} />}
      {status === 'ok' && (list.length === 0
        ? <p className="note">Ничего не нашлось. Измените запрос или категорию.</p>
        : <div className="cards">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>)}
    </>
  );
}
