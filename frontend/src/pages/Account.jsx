import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/Auth.jsx';
import { useToast } from '../context/Toast.jsx';
import { Loading } from '../components/Common.jsx';
import { fmtDate, money, validName, validPhone } from '../utils.js';

// Два окна: вход и регистрация
function AuthForms() {
  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '';

  const [loginForm, setLoginForm] = useState({ phone: '', password: '' });
  const [regForm, setRegForm] = useState({ name: '', phone: '', password: '' });
  const [loginErr, setLoginErr] = useState({});
  const [regErr, setRegErr] = useState({});

  const done = (user) => {
    toast('Здравствуйте, ' + user.full_name.split(' ')[0] + '!');
    if (next) navigate(next, { replace: true });
  };

  const submitLogin = async (e) => {
    e.preventDefault();
    const err = {};
    if (!validPhone(loginForm.phone)) err.phone = 'Введите номер в формате +7 999 123-45-67';
    if (!loginForm.password) err.password = 'Введите пароль';
    setLoginErr(err);
    if (Object.keys(err).length) return;
    try { done(await login(loginForm.phone, loginForm.password)); }
    catch (e2) { setLoginErr({ form: e2.message }); }
  };

  const submitRegister = async (e) => {
    e.preventDefault();
    const err = {};
    if (!validName(regForm.name)) err.name = 'Введите имя (только буквы)';
    if (!validPhone(regForm.phone)) err.phone = 'Введите номер в формате +7 999 123-45-67';
    if (regForm.password.length < 8) err.password = 'Пароль не короче 8 символов';
    setRegErr(err);
    if (Object.keys(err).length) return;
    try { done(await register(regForm.name.trim(), regForm.phone, regForm.password)); }
    catch (e2) { setRegErr({ form: e2.message }); }
  };

  return (
    <div className="auth">
      <form className="box" onSubmit={submitLogin} noValidate>
        <h3>Вход</h3>
        <label>Телефон
          <input type="tel" placeholder="+7 999 123-45-67" value={loginForm.phone} onChange={(e) => setLoginForm({ ...loginForm, phone: e.target.value })} />
          {loginErr.phone && <span className="error">{loginErr.phone}</span>}
        </label>
        <label>Пароль
          <input type="password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
          {loginErr.password && <span className="error">{loginErr.password}</span>}
        </label>
        {loginErr.form && <p className="error">{loginErr.form}</p>}
        <button className="btn btn-green">Войти</button>
      </form>

      <form className="box" onSubmit={submitRegister} noValidate>
        <h3>Регистрация</h3>
        <label>Имя и фамилия
          <input type="text" value={regForm.name} onChange={(e) => setRegForm({ ...regForm, name: e.target.value })} />
          {regErr.name && <span className="error">{regErr.name}</span>}
        </label>
        <label>Телефон
          <input type="tel" placeholder="+7 999 123-45-67" value={regForm.phone} onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })} />
          {regErr.phone && <span className="error">{regErr.phone}</span>}
        </label>
        <label>Пароль
          <input type="password" value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} />
          {regErr.password ? <span className="error">{regErr.password}</span> : <span className="muted small">Не короче 8 символов</span>}
        </label>
        {regErr.form && <p className="error">{regErr.form}</p>}
        <button className="btn btn-green">Зарегистрироваться</button>
      </form>
    </div>
  );
}

// Профиль и история заказов
function Profile() {
  const { user, logout } = useAuth();
  const [orders, setOrders] = useState(null);
  useEffect(() => { api('/orders').then(setOrders).catch(() => setOrders([])); }, []);

  return (
    <>
      <div className="box" style={{ marginBottom: 32 }}>
        <h3>{user.full_name}</h3>
        <p className="muted">{user.phone}</p>
        <button className="btn btn-outline" onClick={logout}>Выйти</button>
      </div>

      <h3>Мои заказы</h3>
      {!orders ? <Loading /> : orders.length === 0
        ? <p className="muted">Заказов пока нет. <Link to="/catalog">Перейти в каталог</Link></p>
        : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Заказ</th><th>Дата</th><th>Статус</th><th>Сумма</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td><Link to={'/orders/' + o.id}>№ {o.order_number}</Link></td>
                    <td>{fmtDate(o.created_at)}</td>
                    <td><span className="status">{o.status}</span></td>
                    <td>{money(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </>
  );
}

export default function Account() {
  const { user, ready } = useAuth();
  return (
    <>
      <h2>Личный кабинет</h2>
      {!ready ? <Loading /> : user ? <Profile /> : <AuthForms />}
    </>
  );
}
