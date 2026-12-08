export const SHOP_NAME = 'Ферма Рядом';

const nf = (min) => new Intl.NumberFormat('ru-RU', { minimumFractionDigits: min, maximumFractionDigits: 2 });
export const money = (v) => nf(Number.isInteger(v) ? 0 : 2).format(v) + '\u00A0₽';
export const round2 = (v) => Math.round(v * 100) / 100;
export const num = (v) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(v);

// «0,5 кг», «10 шт»
export const packLabel = (p) => (p.pack_size ? num(p.pack_size) + '\u00A0' : '') + p.unit_name;

export const plural = (n, [one, few, many]) => {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
};

export const fmtDate = (s) => {
  if (!s) return '';
  const d = new Date(String(s).replace(' ', 'T') + (String(s).includes('Z') ? '' : 'Z'));
  return d.toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
};

export const readJSON = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
};
export const writeJSON = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* приватный режим */ }
};

// ---------- валидация ----------
export const normPhoneDigits = (v) => {
  let d = String(v || '').replace(/\D/g, '');
  if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
  if (d.length === 10) d = '7' + d;
  return d;
};
export const validPhone = (v) => /^7\d{10}$/.test(normPhoneDigits(v));
export const validName = (v) => v.trim().length >= 2 && /^[A-Za-zА-Яа-яЁё\s'.-]+$/.test(v.trim());

// ---------- картинки товаров ----------
// Если у товара в базе есть image_url — берём его.
// Иначе ищем файл в public/images по названию товара.
const IMAGES = [
  ['колбаса докторская', 'kolbasa-doktorskaya'], ['колбаса копчёная', 'kolbasa-kopchenaya'], ['колбаса копченая', 'kolbasa-kopchenaya'],
  ['сосиски', 'sosiski-molochnye'], ['масло сливочное', 'maslo-slivochnoe'],
  ['говядина', 'govyadina'], ['курица', 'kuritsa'], ['кролик', 'krolik'], ['свинина', 'svinina'],
  ['молоко', 'moloko'], ['кефир', 'kefir'], ['йогурт', 'yogurt'], ['сметана', 'smetana'],
  ['сливки', 'slivki'], ['творог', 'tvorog'], ['сыр', 'syr'], ['яйца', 'yaytsa'],
];
export const PLACEHOLDER = '/images/placeholder.jpg';
export const imageUrl = (p) => {
  if (p.image_url) return p.image_url;
  const name = p.name.toLowerCase();
  const hit = IMAGES.find((x) => name.indexOf(x[0]) === 0);
  return hit ? '/images/' + hit[1] + '.jpg' : PLACEHOLDER;
};
