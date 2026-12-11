
const { randomBytes } = require('crypto');
const bcrypt = require('bcryptjs');

const db = require('../config/db');
const orderModel = require('../models/orderModel');
const addressModel = require('../models/addressModel');
const userModel = require('../models/userModel');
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
    const address = addressModel.getOwned(addressId, userId);

    if (!address) {
      throw new AppError(404, 'Адрес не найден');
    }

    const items = orderModel.getCartItems(userId);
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

    orderModel.clearCart(userId);

    return orderId;
  });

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

function getAllOrders() {
  return orderModel.getAllOrders();
}

function getAdminOrderDetails(orderId) {
  const order = orderModel.getByIdForAdmin(orderId);

  if (!order) {
    throw new AppError(404, 'Заказ не найден');
  }

  return {
    ...order,
    items: orderModel.getItemsByOrderId(orderId),
  };
}

// Общая транзакционная операция отмены.
// userId передаётся при отмене клиентом.
// Для администратора userId остаётся null.
function cancelOrderTransaction(orderId, userId = null) {
  const transaction = db.transaction(() => {
    const order = orderModel.getForCancellation(orderId, userId);

    if (!order) {
      throw new AppError(404, 'Заказ не найден');
    }

    if (order.status_name === 'Отменён') {
      throw new AppError(409, 'Заказ уже отменён');
    }

    if (order.status_name !== 'Принят') {
      throw new AppError(
        409,
        'Отменить можно только заказ со статусом «Принят»'
      );
    }

    const cancelledStatusId = orderModel.getStatusId('Отменён');

    if (!cancelledStatusId) {
      throw new AppError(500, 'Статус «Отменён» не найден');
    }

    const items = orderModel.getItemsForStockRestore(orderId);

    if (items.length === 0) {
      throw new AppError(409, 'В заказе отсутствуют товары');
    }

    // Возвращаем все товары на склад.
    for (const item of items) {
      const updated = orderModel.increaseStock(
        item.product_id,
        item.quantity
      );

      if (!updated) {
        throw new AppError(
          500,
          `Не удалось вернуть товар ${item.product_id} на склад`
        );
      }
    }

    // Изменяем статус только после возврата всех товаров.
    const updated = orderModel.updateStatus(
      orderId,
      cancelledStatusId
    );

    if (!updated) {
      throw new AppError(409, 'Не удалось изменить статус заказа');
    }

    return orderId;
  });

  transaction.immediate();
}

// Отмена заказа клиентом с повторной проверкой пароля.
async function cancelCustomerOrder(orderId, userId, password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new AppError(400, 'Введите пароль для подтверждения отмены');
  }

  // Сначала проверяем принадлежность заказа пользователю.
  const order = orderModel.getForCancellation(orderId, userId);

  if (!order) {
    throw new AppError(404, 'Заказ не найден');
  }

  if (order.status_name !== 'Принят') {
    throw new AppError(
      409,
      'Отменить можно только заказ со статусом «Принят»'
    );
  }

  const passwordHash = userModel.findPasswordHashById(userId);

  if (!passwordHash) {
    throw new AppError(401, 'Не удалось подтвердить пользователя');
  }

  const passwordMatches = await bcrypt.compare(password, passwordHash);

  if (!passwordMatches) {
    throw new AppError(401, 'Неверный пароль');
  }

  // Внутри транзакции повторно проверяется статус и владелец.
  cancelOrderTransaction(orderId, userId);

  return getOrderDetails(orderId, userId);
}

// Административная смена статуса.
function updateOrderStatus(orderId, statusName) {
  const order = orderModel.getByIdForAdmin(orderId);

  if (!order) {
    throw new AppError(404, 'Заказ не найден');
  }

  const statusId = orderModel.getStatusId(statusName);

  if (!statusId) {
    throw new AppError(400, 'Неизвестный статус заказа');
  }

  if (statusName === 'Отменён') {
    cancelOrderTransaction(orderId);
    return getAdminOrderDetails(orderId);
  }

  if (order.status_name === 'Отменён') {
    throw new AppError(
      409,
      'Нельзя изменить статус уже отменённого заказа'
    );
  }

  orderModel.updateStatus(orderId, statusId);

  return getAdminOrderDetails(orderId);
}

module.exports = {
  createOrder,
  getUserOrders,
  getOrderDetails,
  getAllOrders,
  getAdminOrderDetails,
  updateOrderStatus,
  cancelCustomerOrder,
};
