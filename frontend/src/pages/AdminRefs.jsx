import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useToast } from '../context/Toast.jsx';
import { Loading, ErrorNote } from '../components/Common.jsx';

// Описание каждого справочника: адрес в API и поля формы.
// show: из какого поля строки брать текст для таблицы (для зоны у улицы это zone_name)
// optionsPath: откуда загрузить варианты для выпадающего списка
const CONFIG = {
  categories: {
    title: 'Категории', path: '/categories',
    fields: [{ key: 'name', label: 'Название', required: true }],
  },
  farms: {
    title: 'Фермы', path: '/farms',
    fields: [
      { key: 'name', label: 'Название', required: true },
      { key: 'description', label: 'Описание', area: true },
    ],
  },
  units: {
    title: 'Единицы измерения', path: '/units',
    fields: [{ key: 'name', label: 'Название (кг, шт, л)', required: true }],
  },
  zones: {
    title: 'Зоны доставки', path: '/delivery-zones',
    fields: [
      { key: 'name', label: 'Название', required: true },
      { key: 'conditions', label: 'Условия доставки', area: true },
    ],
  },
  streets: {
    title: 'Улицы', path: '/streets',
    fields: [
      { key: 'name', label: 'Название улицы', required: true },
      { key: 'zone_id', label: 'Зона доставки', required: true, optionsPath: '/delivery-zones', show: 'zone_name', number: true },
    ],
  },
};

const emptyForm = (fields) => {
  const f = {};
  fields.forEach((x) => { f[x.key] = ''; });
  return f;
};

// Один компонент на все справочники: подробности берутся из CONFIG по свойству kind
export function AdminRefs({ kind }) {
  const cfg = CONFIG[kind];
  const toast = useToast();

  const [rows, setRows] = useState(null);      // null = ещё грузим
  const [error, setError] = useState('');
  const [options, setOptions] = useState({});  // варианты для выпадающих списков
  const [editing, setEditing] = useState(null); // null | 'new' | id записи
  const [form, setForm] = useState(emptyForm(cfg.fields));
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError('');
    api(cfg.path).then(setRows).catch((e) => setError(e.message));
  }, [cfg.path]);

  useEffect(() => {
    load();
    cfg.fields.forEach((f) => {
      if (f.optionsPath) api(f.optionsPath).then((list) => setOptions((o) => Object.assign({}, o, { [f.key]: list }))).catch(() => {});
    });
  }, []); // eslint-disable-line

  const startNew = () => { setEditing('new'); setForm(emptyForm(cfg.fields)); setFormError(''); };

  const startEdit = (row) => {
    const f = {};
    cfg.fields.forEach((x) => { f[x.key] = row[x.key] == null ? '' : String(row[x.key]); });
    setEditing(row.id); setForm(f); setFormError('');
  };

  const change = (key) => (e) => setForm(Object.assign({}, form, { [key]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    const body = {};
    for (const f of cfg.fields) {
      const v = form[f.key].trim();
      if (f.required && !v) { setFormError('Заполните поле «' + f.label + '»'); return; }
      body[f.key] = f.number ? Number(v) : (v || null);
    }
    setBusy(true);
    try {
      if (editing === 'new') await api(cfg.path, { method: 'POST', body });
      else await api(cfg.path + '/' + editing, { method: 'PUT', body });
      toast(editing === 'new' ? 'Запись добавлена' : 'Изменения сохранены');
      setEditing(null);
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row) => {
    if (!window.confirm('Удалить «' + row.name + '»?')) return;
    try {
      await api(cfg.path + '/' + row.id, { method: 'DELETE' });
      toast('Запись удалена');
      load();
    } catch (err) {
      toast(err.message, 'error'); // например, «запись используется товарами»
    }
  };

  if (error) return <ErrorNote message={error} onRetry={load} />;
  if (!rows) return <Loading />;

  return (
    <>
      <div className="admin-bar">
        <h3 style={{ margin: 0 }}>{cfg.title}</h3>
        <button className="btn btn-green" onClick={startNew}>+ Добавить</button>
      </div>

      {editing !== null && (
        <form className="box" onSubmit={save} noValidate style={{ marginBottom: 24 }}>
          <h3>{editing === 'new' ? 'Новая запись' : 'Редактирование'}</h3>
          {cfg.fields.map((f) => (
            <label key={f.key}>{f.label}
              {f.optionsPath ? (
                <select value={form[f.key]} onChange={change(f.key)}>
                  <option value="">Выберите…</option>
                  {(options[f.key] || []).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              ) : f.area ? (
                <textarea rows="3" value={form[f.key]} onChange={change(f.key)} />
              ) : (
                <input type="text" value={form[f.key]} onChange={change(f.key)} />
              )}
            </label>
          ))}
          {formError && <p className="error">{formError}</p>}
          <div className="form-actions">
            <button className="btn" disabled={busy}>{busy ? 'Сохраняем…' : 'Сохранить'}</button>
            <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Отмена</button>
          </div>
        </form>
      )}

      {rows.length === 0 ? <p className="note">Записей пока нет.</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                {cfg.fields.map((f) => <th key={f.key}>{f.label}</th>)}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.id}</td>
                  {cfg.fields.map((f) => <td key={f.key}>{row[f.show || f.key] || '—'}</td>)}
                  <td className="admin-actions">
                    <button className="btn btn-small btn-outline" onClick={() => startEdit(row)}>Изменить</button>
                    <button className="btn btn-small btn-outline" onClick={() => remove(row)}>Удалить</button>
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
