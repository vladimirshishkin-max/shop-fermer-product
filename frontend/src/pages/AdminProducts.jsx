import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useToast } from '../context/Toast.jsx';
import { useShop } from '../context/Shop.jsx';
import { Loading, ErrorNote } from '../components/Common.jsx';
import { money, packLabel } from '../utils.js';

// Пустая форма нового товара. Все значения строками: так удобно для полей ввода.
const EMPTY = {
  name: '', category_id: '', farm_id: '', unit_id: '', price: '', pack_size: '', stock: '0',
  description: '', composition: '', proteins: '', fats: '', carbs: '', shelf_life_days: '',
  image_url: '', is_active: true,
};

// Число из строки: допускаем запятую («12,5»). Пустая строка = нет значения
const toNum = (v) => Number(String(v).trim().replace(',', '.'));
const filled = (v) => String(v).trim() !== '';
const isNum = (v) => filled(v) && isFinite(toNum(v));

// Товар с сервера -> значения формы (всё приводим к строкам)
const toForm = (p) => {
  const f = {};
  Object.keys(EMPTY).forEach((k) => { f[k] = p[k] == null ? '' : String(p[k]); });
  f.is_active = Boolean(p.is_active);
  return f;
};

// Значения формы -> тело запроса. Серверу нужны именно числа, а пустое = null
const numOrNull = (v) => (filled(v) ? toNum(v) : null);
const toBody = (f) => ({
  name: f.name.trim(),
  category_id: Number(f.category_id),
  farm_id: Number(f.farm_id),
  unit_id: Number(f.unit_id),
  price: toNum(f.price),
  pack_size: numOrNull(f.pack_size),
  stock: filled(f.stock) ? toNum(f.stock) : 0,
  description: f.description.trim() || null,
  composition: f.composition.trim() || null,
  proteins: numOrNull(f.proteins),
  fats: numOrNull(f.fats),
  carbs: numOrNull(f.carbs),
  shelf_life_days: numOrNull(f.shelf_life_days),
  image_url: f.image_url.trim() || null,
  is_active: f.is_active,
});

// Проверка формы: возвращает объект ошибок по полям
const validate = (f) => {
  const e = {};
  if (!f.name.trim()) e.name = 'Введите название';
  if (!f.category_id) e.category_id = 'Выберите категорию';
  if (!f.farm_id) e.farm_id = 'Выберите ферму';
  if (!f.unit_id) e.unit_id = 'Выберите единицу';
  if (!isNum(f.price) || toNum(f.price) < 0) e.price = 'Введите цену (число от 0)';
  if (!isNum(f.stock) || !Number.isInteger(toNum(f.stock)) || toNum(f.stock) < 0) e.stock = 'Целое число от 0';
  ['pack_size', 'proteins', 'fats', 'carbs'].forEach((k) => {
    if (filled(f[k]) && (!isNum(f[k]) || toNum(f[k]) < 0)) e[k] = 'Число от 0';
  });
  if (filled(f.shelf_life_days) && (!isNum(f.shelf_life_days) || !Number.isInteger(toNum(f.shelf_life_days)) || toNum(f.shelf_life_days) < 1)) {
    e.shelf_life_days = 'Целое число от 1';
  }
  return e;
};

export default function AdminProducts() {
  const toast = useToast();
  const { reload } = useShop(); // чтобы после изменений обновился публичный каталог

  const [products, setProducts] = useState(null);
  const [cats, setCats] = useState([]);
  const [farms, setFarms] = useState([]);
  const [units, setUnits] = useState([]);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');

  const [editing, setEditing] = useState(null); // null | 'new' | id товара
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // include_inactive=true: админу показываем и скрытые товары
  const load = useCallback(() => {
    setError('');
    api('/products?include_inactive=true').then(setProducts).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
    api('/categories').then(setCats).catch(() => {});
    api('/farms').then(setFarms).catch(() => {});
    api('/units').then(setUnits).catch(() => {});
  }, []); // eslint-disable-line

  const startNew = () => { setEditing('new'); setForm(EMPTY); setErrors({}); window.scrollTo(0, 0); };
  const startEdit = (p) => { setEditing(p.id); setForm(toForm(p)); setErrors({}); window.scrollTo(0, 0); };

  // change('price') возвращает обработчик именно для поля price
  const change = (key) => (e) => setForm(Object.assign({}, form, { [key]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    const err = validate(form);
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      if (editing === 'new') await api('/products', { method: 'POST', body: toBody(form) });
      else await api('/products/' + editing, { method: 'PUT', body: toBody(form) });
      toast(editing === 'new' ? 'Товар добавлен' : 'Изменения сохранены');
      setEditing(null);
      load(); reload();
    } catch (e2) {
      setErrors({ form: e2.message });
    } finally {
      setBusy(false);
    }
  };

  // Скрыть = DELETE (сервер ставит is_active = 0, товар из заказов не пропадает)
  // Показать = PUT с is_active = true
  const toggleActive = async (p) => {
    try {
      if (p.is_active) await api('/products/' + p.id, { method: 'DELETE' });
      else await api('/products/' + p.id, { method: 'PUT', body: toBody(Object.assign(toForm(p), { is_active: true })) });
      toast(p.is_active ? 'Товар скрыт из каталога' : 'Товар снова в каталоге');
      load(); reload();
    } catch (e) { toast(e.message, 'error'); }
  };

  if (error) return <ErrorNote message={error} onRetry={load} />;
  if (!products) return <Loading />;

  const s = q.trim().toLowerCase();
  const list = products.filter((p) => !s || p.name.toLowerCase().indexOf(s) !== -1);

  // Заготовка для поля формы: подпись, ввод и сообщение об ошибке
  const field = (key, label, props) => (
    <label>{label}
      <input type="text" value={form[key]} onChange={change(key)} {...props} />
      {errors[key] && <span className="error">{errors[key]}</span>}
    </label>
  );
  const select = (key, label, items) => (
    <label>{label}
      <select value={form[key]} onChange={change(key)}>
        <option value="">Выберите…</option>
        {items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
      </select>
      {errors[key] && <span className="error">{errors[key]}</span>}
    </label>
  );

  return (
    <>
      {editing !== null && (
        <form className="box" onSubmit={save} noValidate style={{ marginBottom: 24 }}>
          <h3>{editing === 'new' ? 'Новый товар' : 'Редактирование товара'}</h3>

          {field('name', 'Название')}
          <div className="row-3">
            {select('category_id', 'Категория', cats)}
            {select('farm_id', 'Ферма', farms)}
            {select('unit_id', 'Единица измерения', units)}
          </div>
          <div className="row-3">
            {field('price', 'Цена, ₽')}
            {field('pack_size', 'Фасовка (число, например 0,5)')}
            {field('stock', 'Остаток на складе')}
          </div>
          <label>Описание
            <textarea rows="3" value={form.description} onChange={change('description')} />
          </label>
          <label>Состав
            <textarea rows="2" value={form.composition} onChange={change('composition')} />
          </label>
          <div className="row-3">
            {field('proteins', 'Белки, г на 100 г')}
            {field('fats', 'Жиры, г на 100 г')}
            {field('carbs', 'Углеводы, г на 100 г')}
          </div>
          <div className="row-2">
            {field('shelf_life_days', 'Срок годности, суток')}
            {field('image_url', 'Ссылка на фото (необязательно)', { placeholder: '/images/syr.jpg' })}
          </div>
          <label className="check-line">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm(Object.assign({}, form, { is_active: e.target.checked }))} />
            Показывать в каталоге
          </label>

          {errors.form && <p className="error">{errors.form}</p>}
          <div className="form-actions">
            <button className="btn" disabled={busy}>{busy ? 'Сохраняем…' : 'Сохранить'}</button>
            <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Отмена</button>
          </div>
        </form>
      )}

      <div className="admin-bar">
        <input type="search" placeholder="Поиск по названию" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn btn-green" onClick={startNew}>+ Добавить товар</button>
      </div>

      {list.length === 0 ? <p className="note">Товаров не найдено.</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Название</th><th>Категория</th><th>Цена</th><th>Остаток</th><th>Статус</th><th></th></tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className={p.is_active ? '' : 'row-hidden'}>
                  <td>{p.name}<br /><span className="muted small">{packLabel(p)}</span></td>
                  <td>{p.category_name}</td>
                  <td>{money(p.price)}</td>
                  <td>{p.stock}</td>
                  <td><span className="status">{p.is_active ? 'В каталоге' : 'Скрыт'}</span></td>
                  <td className="admin-actions">
                    <button className="btn btn-small btn-outline" onClick={() => startEdit(p)}>Изменить</button>
                    <button className="btn btn-small btn-outline" onClick={() => toggleActive(p)}>{p.is_active ? 'Скрыть' : 'Показать'}</button>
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
