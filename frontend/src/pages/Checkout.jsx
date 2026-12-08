import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/Auth.jsx';
import { useShop } from '../context/Shop.jsx';
import { useToast } from '../context/Toast.jsx';
import { Empty } from '../components/Common.jsx';
import { money, packLabel, validName, validPhone } from '../utils.js';

export default function Checkout() {
  const { user } = useAuth();
  const { lines, cartTotal, resetCart } = useShop();
  const toast = useToast();
  const navigate = useNavigate();

  const [zones, setZones] = useState([]);
  const [streets, setStreets] = useState([]);
  const [saved, setSaved] = useState([]);
  const [addressId, setAddressId] = useState('new');
  const [form, setForm] = useState({ name: user.full_name, phone: user.phone, zone: '', street: '', house: '', building: '', apartment: '', comment: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/delivery-zones').then(setZones).catch(() => {});
    api('/streets').then(setStreets).catch(() => {});
    api('/addresses').then((list) => { setSaved(list); if (list.length) setAddressId(String(list[0].id)); }).catch(() => {});
  }, []);

  // при смене зоны сбрасываем улицу
  const change = (key) => (e) => {
    const next = Object.assign({}, form, { [key]: e.target.value });
    if (key === 'zone') next.street = '';
    setForm(next);
  };
  const zoneStreets = streets.filter((s) => String(s.zone_id) === form.zone);
  const zone = zones.find((z) => String(z.id) === form.zone);

  if (lines.length === 0) return <Empty title="Корзина пуста" to="/catalog" cta="Перейти в каталог" />;

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!validName(form.name)) err.name = 'Введите имя (только буквы)';
    if (!validPhone(form.phone)) err.phone = 'Введите номер в формате +7 999 123-45-67';
    if (addressId === 'new') {
      if (!form.zone) err.zone = 'Выберите зону доставки';
      if (!form.street) err.street = 'Выберите улицу';
      if (!form.house.trim()) err.house = 'Укажите дом';
    }
    if (lines.some((l) => l.quantity > l.product.stock)) err.form = 'Некоторых товаров не хватает на складе — поправьте корзину.';
    setErrors(err);
    if (Object.keys(err).length) return;

    setBusy(true);
    try {
      let address_id = Number(addressId);
      if (addressId === 'new') {
        const a = await api('/addresses', { method: 'POST', body: {
          street_id: Number(form.street), house: form.house.trim(),
          building: form.building.trim() || undefined, apartment: form.apartment.trim() || undefined,
        } });
        address_id = a.id;
      }
      // API заказа принимает только адрес и комментарий.
      // Если получатель не совпадает с владельцем аккаунта — дописываем его в комментарий.
      const parts = [];
      if (form.name.trim() !== user.full_name || form.phone.replace(/\D/g, '') !== user.phone.replace(/\D/g, '')) {
        parts.push('Получатель: ' + form.name.trim() + ', ' + form.phone.trim());
      }
      if (form.comment.trim()) parts.push(form.comment.trim());

      const order = await api('/orders', { method: 'POST', body: { address_id, comment: parts.join('. ') || undefined } });
      resetCart();
      toast('Заказ № ' + order.order_number + ' успешно принят');
      navigate('/orders/' + order.id, { replace: true });
    } catch (e2) {
      setErrors({ form: e2.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h2>Оформление заказа</h2>

      <div className="two-columns">
        <form className="box" id="order-form" onSubmit={submit} noValidate>
          <h3>Получатель</h3>
          <div className="row-2">
            <label>Имя
              <input type="text" value={form.name} onChange={change('name')} />
              {errors.name && <span className="error">{errors.name}</span>}
            </label>
            <label>Телефон
              <input type="tel" value={form.phone} onChange={change('phone')} placeholder="+7 999 123-45-67" />
              {errors.phone && <span className="error">{errors.phone}</span>}
            </label>
          </div>

          <h3>Адрес доставки</h3>
          {saved.map((a) => (
            <label key={a.id} className="radio-line">
              <input type="radio" name="address" checked={addressId === String(a.id)} onChange={() => setAddressId(String(a.id))} />
              {a.street_name}, д. {a.house}{a.building ? ', корп. ' + a.building : ''}{a.apartment ? ', кв. ' + a.apartment : ''} ({a.zone_name})
            </label>
          ))}
          {saved.length > 0 && (
            <label className="radio-line">
              <input type="radio" name="address" checked={addressId === 'new'} onChange={() => setAddressId('new')} /> Новый адрес
            </label>
          )}

          {addressId === 'new' && (
            <>
              <div className="row-2">
                <label>Зона доставки
                  <select value={form.zone} onChange={change('zone')}>
                    <option value="">Выберите зону</option>
                    {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
                  </select>
                  {errors.zone && <span className="error">{errors.zone}</span>}
                  {zone && <span className="muted small">{zone.conditions}</span>}
                </label>
                <label>Улица
                  <select value={form.street} onChange={change('street')} disabled={!form.zone}>
                    <option value="">{form.zone ? 'Выберите улицу' : 'Сначала выберите зону'}</option>
                    {zoneStreets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  {errors.street && <span className="error">{errors.street}</span>}
                </label>
              </div>
              <div className="row-3">
                <label>Дом <input type="text" value={form.house} onChange={change('house')} />{errors.house && <span className="error">{errors.house}</span>}</label>
                <label>Корпус <input type="text" value={form.building} onChange={change('building')} /></label>
                <label>Квартира <input type="text" value={form.apartment} onChange={change('apartment')} /></label>
              </div>
            </>
          )}

          <label>Комментарий
            <textarea rows="3" value={form.comment} onChange={change('comment')} placeholder="Например: позвонить перед доставкой" />
          </label>
        </form>

        <div className="box">
          <h3>Ваш заказ</h3>
          <ul className="order-list">
            {lines.map(({ product: p, quantity, total }) => (
              <li key={p.id}><span>{p.name} × {quantity} <span className="muted small">({packLabel(p)})</span></span><b>{money(total)}</b></li>
            ))}
          </ul>
          <div className="order-total"><span>Итого</span><span>{money(cartTotal)}</span></div>
          {errors.form && <p className="error">{errors.form}</p>}
          <button className="btn" form="order-form" disabled={busy}>{busy ? 'Отправляем…' : 'Подтвердить заказ'}</button>
        </div>
      </div>
    </>
  );
}
