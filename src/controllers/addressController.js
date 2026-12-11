
const addressModel = require('../models/addressModel');
const AppError = require('../utils/AppError');
const {
  parseId,
  requireString,
  optionalString,
  requireInt,
} = require('../utils/validate');

const MAX_ACTIVE_ADDRESSES = 10;

// Допустимые форматы:
// 12
// 12А
// 12а
// 12/1
// 12А/2
const HOUSE_REGEX = /^\d{1,5}[А-Яа-яЁё]?(?:\/\d{1,5})?$/;

// Корпус и квартира:
// 2
// 2А
// 2а
// 2/1
const BUILDING_REGEX = /^\d{1,5}[А-Яа-яЁё]?(?:\/\d{1,5})?$/;
const APARTMENT_REGEX = /^\d{1,5}[А-Яа-яЁё]?(?:\/\d{1,5})?$/;

const toDto = (row) => ({
  ...row,
  is_active: Boolean(row.is_active),
});

function validateAddressPart(value, field, regex, required = false) {
  if (value === null) {
    if (required) {
      throw new AppError(400, `Поле "${field}" обязательно`);
    }
    return null;
  }

  const normalized = value.trim();

  if (!normalized) {
    if (required) {
      throw new AppError(400, `Поле "${field}" обязательно`);
    }
    return null;
  }

  if (normalized.length > 20) {
    throw new AppError(
      400,
      `Поле "${field}" не должно быть длиннее 20 символов`
    );
  }

  if (!regex.test(normalized)) {
    throw new AppError(
      400,
      `Поле "${field}" содержит некорректный номер. Используйте цифры и, при необходимости, одну букву русского алфавита или дробь`
    );
  }

  return normalized;
}

function parseBody(body = {}) {
  return {
    street_id: requireInt(body.street_id, 'street_id', { min: 1 }),

    house: validateAddressPart(
      requireString(body.house, 'house'),
      'Дом',
      HOUSE_REGEX,
      true
    ),

    building: validateAddressPart(
      optionalString(body.building, 'building'),
      'building',
      BUILDING_REGEX
    ),

    apartment: validateAddressPart(
      optionalString(body.apartment, 'apartment'),
      'apartment',
      APARTMENT_REGEX
    ),
  };
}

function getOwnedOr404(req) {
  const address = addressModel.getOwned(
    parseId(req.params.id),
    req.user.id
  );

  if (!address) {
    throw new AppError(404, 'Адрес не найден');
  }

  return address;
}

exports.list = (req, res) => {
  res.json(
    addressModel.listByUser(req.user.id).map(toDto)
  );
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
    throw new AppError(
      400,
      `Нельзя хранить больше ${MAX_ACTIVE_ADDRESSES} адресов`
    );
  }

  const row = addressModel.create({
    ...data,
    user_id: req.user.id,
  });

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

  res.json(
    toDto(addressModel.update(address.id, req.user.id, data))
  );
};

// Мягкое удаление
exports.remove = (req, res) => {
  const address = getOwnedOr404(req);

  addressModel.deactivate(address.id, req.user.id);

  res.status(204).end();
};
