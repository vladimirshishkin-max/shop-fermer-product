const db = require('../config/db');

const orderModel = {
  getCartItems(userId) {
    return db.prepare(`
      SELECT
        ci.product_id,
        ci.quantity,
        p.name,
        p.price_kop,
        p.stock,
        p.is_active,
        p.pack_size,
        u.name AS unit_name
      FROM cart_items ci
      JOIN products p ON p.id = ci.product_id
      JOIN units u ON u.id = p.unit_id
      WHERE ci.user_id = ?
      ORDER BY ci.id
    `).all(userId);
  },

  getAllByUserId(userId) {
  return db.prepare(`
    SELECT
      o.id,
      o.order_number,
      o.created_at,
      o.total_kop,
      o.comment,
      os.name AS status_name,
      a.id AS address_id,
      s.name AS street_name,
      z.name AS zone_name,
      a.house,
      a.building,
      a.apartment,
      COUNT(oi.id) AS items_count
    FROM orders o
    JOIN order_statuses os ON os.id = o.status_id
    JOIN addresses a ON a.id = o.address_id
    JOIN streets s ON s.id = a.street_id
    JOIN delivery_zones z ON z.id = s.zone_id
    LEFT JOIN order_items oi ON oi.order_id = o.id
    WHERE o.user_id = ?
    GROUP BY o.id
    ORDER BY o.created_at DESC, o.id DESC
  `).all(userId);
},

  getStatusId(name) {
    const row = db.prepare(`
      SELECT id FROM order_statuses WHERE name = ?
    `).get(name);

    return row?.id;
  },

  createOrder({ userId, addressId, statusId, orderNumber, totalKop, comment }) {
    const result = db.prepare(`
      INSERT INTO orders (
        user_id, address_id, status_id,
        order_number, total_kop, comment
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(userId, addressId, statusId, orderNumber, totalKop, comment);

    return result.lastInsertRowid;
  },

  addItem({ orderId, productId, quantity, priceKop }) {
    db.prepare(`
      INSERT INTO order_items (
        order_id, product_id, quantity, price_kop_at_purchase
      )
      VALUES (?, ?, ?, ?)
    `).run(orderId, productId, quantity, priceKop);
  },

  decreaseStock(productId, quantity) {
    return db.prepare(`
      UPDATE products
      SET stock = stock - ?
      WHERE id = ?
        AND is_active = 1
        AND stock >= ?
    `).run(quantity, productId, quantity).changes > 0;
  },

  clearCart(userId) {
    return db.prepare(`
      DELETE FROM cart_items WHERE user_id = ?
    `).run(userId).changes;
  },

  getByIdForUser(orderId, userId) {
    return db.prepare(`
      SELECT
        o.id,
        o.order_number,
        o.created_at,
        o.total_kop,
        o.comment,
        os.name AS status_name,
        a.id AS address_id,
        s.name AS street_name,
        z.name AS zone_name,
        a.house,
        a.building,
        a.apartment
      FROM orders o
      JOIN order_statuses os ON os.id = o.status_id
      JOIN addresses a ON a.id = o.address_id
      JOIN streets s ON s.id = a.street_id
      JOIN delivery_zones z ON z.id = s.zone_id
      WHERE o.id = ? AND o.user_id = ?
    `).get(orderId, userId);
  },

  getItemsByOrderId(orderId) {
    return db.prepare(`
      SELECT
        oi.id,
        oi.product_id,
        oi.quantity,
        oi.price_kop_at_purchase,
        p.name,
        p.pack_size,
        u.name AS unit_name
      FROM order_items oi
      JOIN products p ON p.id = oi.product_id
      JOIN units u ON u.id = p.unit_id
      WHERE oi.order_id = ?
      ORDER BY oi.id
    `).all(orderId);
  },
};

module.exports = orderModel;