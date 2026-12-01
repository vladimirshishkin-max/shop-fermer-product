const db = require('../config/db');

const SELECT = `
  SELECT a.id, a.street_id, s.name AS street_name,
         s.zone_id, z.name AS zone_name, z.conditions AS zone_conditions,
         a.house, a.building, a.apartment, a.is_active
  FROM addresses a
  JOIN streets s        ON s.id = a.street_id
  JOIN delivery_zones z ON z.id = s.zone_id
`;

const addressModel = {
  listByUser(userId) {
    return db.prepare(`${SELECT} WHERE a.user_id = ? AND a.is_active = 1 ORDER BY a.id`).all(userId);
  },

  // Возвращает адрес только если он принадлежит этому пользователю и не удалён
  getOwned(id, userId) {
    return db
      .prepare(`${SELECT} WHERE a.id = ? AND a.user_id = ? AND a.is_active = 1`)
      .get(id, userId);
  },

  countActive(userId) {
    return db
      .prepare('SELECT COUNT(*) AS n FROM addresses WHERE user_id = ? AND is_active = 1')
      .get(userId).n;
  },

  streetExists(streetId) {
    return Boolean(db.prepare('SELECT 1 FROM streets WHERE id = ?').get(streetId));
  },

  isUsedInOrders(id) {
    return Boolean(db.prepare('SELECT 1 FROM orders WHERE address_id = ? LIMIT 1').get(id));
  },

  create({ user_id, street_id, house, building, apartment }) {
    const info = db
      .prepare(
        `INSERT INTO addresses (user_id, street_id, house, building, apartment)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(user_id, street_id, house, building, apartment);
    return addressModel.getOwned(info.lastInsertRowid, user_id);
  },

  update(id, userId, { street_id, house, building, apartment }) {
    db.prepare(
      `UPDATE addresses
       SET street_id = ?, house = ?, building = ?, apartment = ?
       WHERE id = ? AND user_id = ?`
    ).run(street_id, house, building, apartment, id, userId);
    return addressModel.getOwned(id, userId);
  },

  deactivate(id, userId) {
    return (
      db
        .prepare('UPDATE addresses SET is_active = 0 WHERE id = ? AND user_id = ?')
        .run(id, userId).changes > 0
    );
  },
};

module.exports = addressModel;