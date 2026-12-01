
const db = require('../config/db');

const favoriteModel = {
  getAllByUserId(userId) {
    return db.prepare(`
      SELECT
        f.id,
        p.id AS product_id,
        p.name,
        p.description,
        p.image_url,
        p.price_kop,
        p.pack_size,
        p.stock,
        p.is_active,
        u.name AS unit_name
      FROM favorites f
      JOIN products p ON p.id = f.product_id
      JOIN units u ON u.id = p.unit_id
      WHERE f.user_id = ?
      ORDER BY f.id
    `).all(userId);
  },

  getProduct(productId) {
    return db.prepare(`
      SELECT id, name, is_active
      FROM products
      WHERE id = ?
    `).get(productId);
  },

  add(userId, productId) {
    db.prepare(`
      INSERT OR IGNORE INTO favorites (user_id, product_id)
      VALUES (?, ?)
    `).run(userId, productId);
  },

  remove(userId, productId) {
    return db.prepare(`
      DELETE FROM favorites
      WHERE user_id = ? AND product_id = ?
    `).run(userId, productId).changes > 0;
  },
};

module.exports = favoriteModel;
