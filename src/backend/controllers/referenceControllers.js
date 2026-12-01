const models = require('../models/referenceModels');
const AppError = require('../utils/AppError');
const { parseId, requireString, optionalString, requireInt } = require('../utils/validate');

function createReferenceController(model, parse) {
  return {
    list: (req, res) => {
      res.json(model.getAll());
    },
    getOne: (req, res) => {
      const row = model.getById(parseId(req.params.id));
      if (!row) throw new AppError(404, 'Запись не найдена');
      res.json(row);
    },
    create: (req, res) => {
      res.status(201).json(model.create(parse(req.body ?? {})));
    },
    update: (req, res) => {
      const row = model.update(parseId(req.params.id), parse(req.body ?? {}));
      if (!row) throw new AppError(404, 'Запись не найдена');
      res.json(row);
    },
    remove: (req, res) => {
      if (!model.remove(parseId(req.params.id))) throw new AppError(404, 'Запись не найдена');
      res.status(204).end();
    },
  };
}

module.exports = {
  units: createReferenceController(models.units, (b) => ({
    name: requireString(b.name, 'name'),
  })),
  farms: createReferenceController(models.farms, (b) => ({
    name: requireString(b.name, 'name'),
    description: optionalString(b.description, 'description'),
  })),
  zones: createReferenceController(models.zones, (b) => ({
    name: requireString(b.name, 'name'),
    conditions: optionalString(b.conditions, 'conditions'),
  })),
  streets: createReferenceController(models.streets, (b) => ({
    zone_id: requireInt(b.zone_id, 'zone_id', { min: 1 }),
    name: requireString(b.name, 'name'),
  })),
};