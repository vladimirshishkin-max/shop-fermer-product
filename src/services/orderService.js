const { randomBytes } = require('crypto');

const db = require('../config/db');
const orderModel = require('../models/orderModel');
const addressModel = require('../models/addressModel');
const AppError = require('../utils/AppError');

function generateOrderNumber() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');

  return `ORD-${date}-${randomBytes(3).toString('hex').toUpperCase()}`;
}

function checkCartItems(items) {
  if (items.length === 0) {
    throw new AppError(400, 'Корзина пуста');
  }

  for (const item of items) {
    if (!item.is_active) {
      throw new AppError(409, `Товар "${item.name}" больше недоступен`);
    }

    if (item.quantity > item.stock) {
      throw new AppError(
        409,
        `Недостаточно товара "${item.name}". Доступно: ${item.stock}`
      );
    }
  }

  const totalKop = items.reduce(
    (sum, item) => sum + item.price_kop * item.quantity,
    0
  );

  if (!Number.isSafeInteger(totalKop)) {
    throw new AppError(400, 'Некорректная сумма заказа');
  }

  return totalKop;
}

function createOrder(userId, { addressId, comment }) {
  const transaction = db.transaction(() => {
    // Проверяем, что адрес принадлежит пользователю и активен.
    const address = addressModel.getOwned(addressId, userId);

    if (!address) {
      throw new AppError(404, 'Адрес не найден');
    }

    // Получаем актуальное содержимое корзины.
    const items = orderModel.getCartItems(userId);

    // Проверяем доступность товаров и рассчитываем сумму.
    const totalKop = checkCartItems(items);

    const statusId = orderModel.getStatusId('Принят');

    if (!statusId) {
      throw new AppError(500, 'Статус заказа не найден');
    }

    const orderNumber = generateOrderNumber();

    const orderId = orderModel.createOrder({
      userId,
      addressId,
      statusId,
      orderNumber,
      totalKop,
      comment,
    });

    // Сохраняем позиции и списываем товары со склада.
    for (const item of items) {
      const updated = orderModel.decreaseStock(
        item.product_id,
        item.quantity
      );

      if (!updated) {
        throw new AppError(
          409,
          `Не удалось зарезервировать товар "${item.name}"`
        );
      }

      orderModel.addItem({
        orderId,
        productId: item.product_id,
        quantity: item.quantity,
        priceKop: item.price_kop,
      });
    }

    // Очищаем корзину только после успешного оформления.
    orderModel.clearCart(userId);

    return orderId;
  });

  // При любой ошибке все изменения откатываются.
  const orderId = transaction.immediate();

  return getOrderDetails(orderId, userId);
}

function getOrderDetails(orderId, userId) {
  const order = orderModel.getByIdForUser(orderId, userId);

  if (!order) {
    throw new AppError(404, 'Заказ не найден');
  }

  return {
    ...order,
    items: orderModel.getItemsByOrderId(orderId),
  };
}

function getUserOrders(userId) {
  return orderModel.getAllByUserId(userId);
}

module.exports = {
  createOrder,
  getUserOrders,
  getOrderDetails,
};