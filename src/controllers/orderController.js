
const orderService = require('../services/orderService');
const { parseId, optionalString } = require('../utils/validate');
const { kopToRub } = require('../utils/money');

function toDto(order) {
  return {
    id: order.id,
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

exports.create = (req, res) => {
  const body = req.body || {};

  const addressId = parseId(body.address_id);
  const comment = optionalString(body.comment, 'comment') || null;

  const order = orderService.createOrder(req.user.id, {
    addressId,
    comment,
  });

  res.status(201).json(toDto(order));
};

exports.list = (req, res) => {
  const orders = orderService.getUserOrders(req.user.id);

  res.json(
    orders.map((order) => ({
      id: order.id,
      order_number: order.order_number,
      status: order.status_name,
      created_at: order.created_at,
      total: kopToRub(order.total_kop),
      comment: order.comment,
      items_count: order.items_count,

      address: {
        id: order.address_id,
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
  const order = orderService.getOrderDetails(orderId, req.user.id);

  res.json(toDto(order));
};

// Отмена заказа клиентом с повторным вводом пароля
exports.cancel = async (req, res, next) => {
  try {
    const orderId = parseId(req.params.id);
    const password = req.body?.password;

    const order = await orderService.cancelCustomerOrder(
      orderId,
      req.user.id,
      password
    );

    res.json({
      message: 'Заказ успешно отменён',
      order: toDto(order),
    });
  } catch (error) {
    next(error);
  }
};
