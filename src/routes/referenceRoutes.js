const express = require('express');
const ctrl = require('../controllers/referenceControllers');
const { authenticate, requireRole } = require('../middleware/auth');

const admin = [authenticate, requireRole('admin')];

// Чтение открыто всем (покупателю нужны фермы, зоны и улицы), изменение только админу
function crudRouter(c) {
  const r = express.Router();
  r.get('/', c.list);
  r.get('/:id', c.getOne);
  r.post('/', ...admin, c.create);
  r.put('/:id', ...admin, c.update);
  r.delete('/:id', ...admin, c.remove);
  return r;
}

const router = express.Router();
router.use('/units', crudRouter(ctrl.units));
router.use('/farms', crudRouter(ctrl.farms));
router.use('/delivery-zones', crudRouter(ctrl.zones));
router.use('/streets', crudRouter(ctrl.streets));

module.exports = router;