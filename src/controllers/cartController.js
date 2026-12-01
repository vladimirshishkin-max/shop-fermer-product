
const cartModel = require('../models/cartModel');
const AppError = require('../utils/AppError');
const { parseId, requireInt } = require('../utils/validate');
const { kopToRub } = require('../utils/money');

function parseQuantity(body = {}) {
  return requireInt(body.quantity, 'quantity', { min: 1 });
}

function getProductOr404(productId) {
  const product = cartModel.getProduct(productId);

  if (!product || !product.is_active) {
    throw new AppError(404, 'Товар не найден');
  }

  return product;
}

function checkStock(product, quantity) {
  if (quantity > product.stock) {
    throw new AppError(
      409,
      `Недостаточно товара на складе. Доступно: ${product.stock}`
    );
  }
}

function toDto(row) {
  const available = Boolean(row.is_active) && row.stock > 0;
  const enough = row.quantity <= row.stock;

  return {
    id: row.id,
    product_id: row.product_id,
    name: row.name,
    description: row.description,
    image_url: row.image_url,
    price: kopToRub(row.price_kop),
    unit_name: row.unit_name,
    pack_size: row.pack_size,
    stock: row.stock,
    quantity: row.quantity,
    line_total: kopToRub(row.price_kop * row.quantity),
    available,
    enough,
  };
}

exports.getCart = (req, res) => {
  const items = cartModel.getAllByUserId(req.user.id).map(toDto);

  const total = items.reduce((sum, item) => {
    return item.available && item.enough ? sum + item.line_total : sum;
  }, 0);

  res.json({
    items,
    total: Number(total.toFixed(2)),
  });
};

exports.addItem = (req, res) => {
  const productId = parseId(req.body.product_id);
  const quantity = parseQuantity(req.body);

  const product = getProductOr404(productId);
  const existing = cartModel.getItem(req.user.id, productId);
  const newQuantity = (existing?.quantity || 0) + quantity;

  checkStock(product, newQuantity);

  cartModel.add(req.user.id, productId, quantity);

  const item = cartModel
    .getAllByUserId(req.user.id)
    .find((row) => row.product_id === productId);

  res.status(200).json(toDto(item));
};

exports.updateItem = (req, res) => {
  const productId = parseId(req.params.productId);
  const quantity = parseQuantity(req.body);

  const existing = cartModel.getItem(req.user.id, productId);

  if (!existing) {
    throw new AppError(404, 'Товар не найден в корзине');
  }

  const product = getProductOr404(productId);
  checkStock(product, quantity);

  cartModel.setQuantity(req.user.id, productId, quantity);

  const item = cartModel
    .getAllByUserId(req.user.id)
    .find((row) => row.product_id === productId);

  res.json(toDto(item));
};

exports.removeItem = (req, res) => {
  const productId = parseId(req.params.productId);

  cartModel.removeItem(req.user.id, productId);

  res.status(204).end();
};

exports.clear = (req, res) => {
  cartModel.clear(req.user.id);

  res.status(204).end();
};
