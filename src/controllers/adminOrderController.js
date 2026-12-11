const orderService = require('../services/orderService');
const { parseId, requireString } = require('../utils/validate');
const { kopToRub } = require('../utils/money');

function toDto(order) {
  return {
    id: order.id,
    user_id: order.user_id,
    customer: {
      full_name: order.full_name,
      phone: order.phone,
    },
    order_number: order.order_number,
    status: order.status_name,
    created_at: order.created_at,
    total: kopToRub(order.total_kop),
    comment: order.comment,
    address: {
      id: order.address_id,
      zone_name: order.zone_name,
      street_name: order.street_name,
      house: order.house,
      building: order.building,
      apartment: order.apartment,
    },
    items: order.items.map((item) => ({
      id: item.id,
      product_id: item.product_id,
      name: item.name,
      quantity: item.quantity,
      unit_name: item.unit_name,
      pack_size: item.pack_size,
      price: kopToRub(item.price_kop_at_purchase),
      line_total: kopToRub(
        item.price_kop_at_purchase * item.quantity
      ),
    })),
  };
}

exports.list = (req, res) => {
  const orders = orderService.getAllOrders();

  res.json(
    orders.map((order) => ({
      id: order.id,
      user_id: order.user_id,
      full_name: order.full_name,
      phone: order.phone,
      order_number: order.order_number,
      status: order.status_name,
      created_at: order.created_at,
      total: kopToRub(order.total_kop),
      comment: order.comment,
      items_count: order.items_count,
      address: {
        zone_name: order.zone_name,
        street_name: order.street_name,
        house: order.house,
        building: order.building,
        apartment: order.apartment,
      },
    }))
  );
};

exports.getOne = (req, res) => {
  const orderId = parseId(req.params.id);
  const order = orderService.getAdminOrderDetails(orderId);

  res.json(toDto(order));
};

exports.updateStatus = (req, res) => {
  const orderId = parseId(req.params.id);
  const status = requireString(
    (req.body ?? {}).status,
    'status'
  );

  const order = orderService.updateOrderStatus(orderId, status);

  res.json(toDto(order));
};