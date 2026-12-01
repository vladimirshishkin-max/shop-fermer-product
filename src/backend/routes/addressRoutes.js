const router = require('express').Router();
const c = require('../controllers/addressController');
const { authenticate } = require('../middleware/auth');

// Все маршруты адресов только для авторизованных
router.use(authenticate);

router.get('/', c.list);
router.get('/:id', c.getOne);
router.post('/', c.create);
router.put('/:id', c.update);
router.delete('/:id', c.remove);

module.exports = router;