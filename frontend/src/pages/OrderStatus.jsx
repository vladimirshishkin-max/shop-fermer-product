import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useToast } from '../context/Toast.jsx';
import { Loading, ErrorNote } from '../components/Common.jsx';
import { fmtDate, money, packLabel } from '../utils.js';

// статус в базе → подпись на странице
const STEPS = [
  ['Принят', 'Заказ принят'],
  ['В доставке', 'Заказ передан в доставку'],
  ['Доставлен', 'Заказ доставлен'],
];

export default function OrderStatus() {
  const { id } = useParams();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const lastStatus = useRef(null);

  // обновляем статус каждые 15 секунд; при смене показываем уведомление
  useEffect(() => {
    let stopped = false;
    const load = () => api('/orders/' + id).then((o) => {
      if (stopped) return;
      if (lastStatus.current && lastStatus.current !== o.status) {
        const step = STEPS.find((s) => s[0] === o.status);
        toast(step ? step[1] : 'Статус заказа: ' + o.status, o.status === 'Отменён' ? 'error' : undefined);
      }
      lastStatus.current = o.status;
      setOrder(o);
    }).catch((e) => { if (!stopped) setError(e.status === 404 ? 'Заказ не найден.' : e.message); });

    load();
    const timer = setInterval(load, 15000);
    return () => { stopped = true; clearInterval(timer); };
  }, [id]); // eslint-disable-line

  if (error) return <ErrorNote message={error} />;
  if (!order) return <Loading />;

  const current = STEPS.findIndex((s) => s[0] === order.status);
  const a = order.address;

  return (
    <>
      <h2>Заказ № {order.order_number}</h2>
      <p className="muted">от {fmtDate(order.created_at)}</p>

      {order.status === 'Отменён'
        ? <p className="error">Заказ отменён.</p>
        : (
          <ol className="steps">
            {STEPS.map((s, i) => <li key={s[0]} className={i < current ? 'done' : i === current ? 'current' : ''}>{s[1]}</li>)}
          </ol>
        )}

      <div className="box order-box">
        <h3>Состав заказа</h3>
        <table className="table">
          <tbody>
            {order.items.map((i) => (
              <tr key={i.id}><td>{i.name}</td><td>{i.quantity} × {packLabel(i)}</td><td className="right">{money(i.line_total)}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="right"><b>Итого: {money(order.total)}</b></p>
      </div>

      <div className="box order-box">
        <h3>Доставка</h3>
        <p>{a.zone_name}, {a.street_name}, д. {a.house}{a.building ? ', корп. ' + a.building : ''}{a.apartment ? ', кв. ' + a.apartment : ''}</p>
        {order.comment && <p className="muted">Комментарий: {order.comment}</p>}
      </div>

      <p><Link to="/account">← Мои заказы</Link></p>
    </>
  );
}
