
const db = require('../config/db');

const cartModel = {
  getAllByUserId(userId) {
    return db.prepare(`
      SELECT
        ci.id,
        ci.product_id,
        ci.quantity,
        p.name,
        p.description,
        p.image_url,
        p.price_kop,
        p.pack_size,
        p.stock,
        p.is_active,
        u.name AS unit_name
      FROM cart_items ci
      JOIN products p ON p.id = ci.product_id
      JOIN units u ON u.id = p.unit_id
      WHERE ci.user_id = ?
      ORDER BY ci.id
    `).all(userId);
  },

  getProduct(productId) {
    return db.prepare(`
      SELECT
        p.id,
        p.name,
        p.price_kop,
        p.pack_size,
        p.stock,
        p.is_active,
        u.name AS unit_name
      FROM products p
      JOIN units u ON u.id = p.unit_id
      WHERE p.id = ?
    `).get(productId);
  },

  getItem(userId, productId) {
    return db.prepare(`
      SELECT id, quantity
      FROM cart_items
      WHERE user_id = ? AND product_id = ?
    `).get(userId, productId);
  },

  add(userId, productId, quantity) {
    db.prepare(`
      INSERT INTO cart_items (user_id, product_id, quantity)
      VALUES (?, ?, ?)
      ON CONFLICT(user_id, product_id)
      DO UPDATE SET quantity = cart_items.quantity + excluded.quantity
    `).run(userId, productId, quantity);
  },

  setQuantity(userId, productId, quantity) {
    return db.prepare(`
      UPDATE cart_items
      SET quantity = ?
      WHERE user_id = ? AND product_id = ?
    `).run(quantity, userId, productId).changes > 0;
  },

  removeItem(userId, productId) {
    return db.prepare(`
      DELETE FROM cart_items
      WHERE user_id = ? AND product_id = ?
    `).run(userId, productId).changes > 0;
  },

  clear(userId) {
    return db.prepare(`
      DELETE FROM cart_items
      WHERE user_id = ?
    `).run(userId).changes;
  },
};

module.exports = cartModel;
