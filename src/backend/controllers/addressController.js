const addressModel = require('../models/addressModel');
const AppError = require('../utils/AppError');
const { parseId, requireString, optionalString, requireInt } = require('../utils/validate');

const MAX_ACTIVE_ADDRESSES = 10;

const toDto = (row) => ({ ...row, is_active: Boolean(row.is_active) });

function short(value, field, max = 20) {
  if (value !== null && value.length > max) {
    throw new AppError(400, `Поле "${field}" не должно быть длиннее ${max} символов`);
  }
  return value;
}

function parseBody(body = {}) {
  return {
    street_id: requireInt(body.street_id, 'street_id', { min: 1 }),
    house: short(requireString(body.house, 'house'), 'house'),
    building: short(optionalString(body.building, 'building'), 'building'),
    apartment: short(optionalString(body.apartment, 'apartment'), 'apartment'),
  };
}

function getOwnedOr404(req) {
  const address = addressModel.getOwned(parseId(req.params.id), req.user.id);
  if (!address) throw new AppError(404, 'Адрес не найден');
  return address;
}

exports.list = (req, res) => {
  res.json(addressModel.listByUser(req.user.id).map(toDto));
};

exports.getOne = (req, res) => {
  res.json(toDto(getOwnedOr404(req)));
};

exports.create = (req, res) => {
  const data = parseBody(req.body);

  if (!addressModel.streetExists(data.street_id)) {
    throw new AppError(400, 'Улица не найдена');
  }
  if (addressModel.countActive(req.user.id) >= MAX_ACTIVE_ADDRESSES) {
    throw new AppError(400, `Нельзя хранить больше ${MAX_ACTIVE_ADDRESSES} адресов`);
  }

  const row = addressModel.create({ ...data, user_id: req.user.id });
  res.status(201).json(toDto(row));
};

exports.update = (req, res) => {
  const address = getOwnedOr404(req);
  const data = parseBody(req.body);

  if (!addressModel.streetExists(data.street_id)) {
    throw new AppError(400, 'Улица не найдена');
  }
  if (addressModel.isUsedInOrders(address.id)) {
    throw new AppError(
      409,
      'Адрес использован в заказах и не может быть изменён. Создайте новый адрес, а этот удалите'
    );
  }

  res.json(toDto(addressModel.update(address.id, req.user.id, data)));
};

// Мягкое удаление: старые заказы продолжают ссылаться на адрес
exports.remove = (req, res) => {
  const address = getOwnedOr404(req);
  addressModel.deactivate(address.id, req.user.id);
  res.status(204).end();
};