
const favoriteModel = require('../models/favoriteModel');
const AppError = require('../utils/AppError');
const { parseId } = require('../utils/validate');
const { kopToRub } = require('../utils/money');

function getProductOr404(productId) {
  const product = favoriteModel.getProduct(productId);

  if (!product || !product.is_active) {
    throw new AppError(404, 'Товар не найден');
  }

  return product;
}

function toDto(row) {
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
    is_active: Boolean(row.is_active),
  };
}

exports.list = (req, res) => {
  const items = favoriteModel
    .getAllByUserId(req.user.id)
    .map(toDto);

  res.json(items);
};

exports.add = (req, res) => {
  const productId = parseId(req.params.productId);

  getProductOr404(productId);
  favoriteModel.add(req.user.id, productId);

  res.status(200).json({ message: 'Товар добавлен в избранное' });
};

exports.remove = (req, res) => {
  const productId = parseId(req.params.productId);

  favoriteModel.remove(req.user.id, productId);

  res.status(204).end();
};
