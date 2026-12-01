
const router = require('express').Router();
const c = require('../controllers/cartController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', c.getCart);
router.post('/items', c.addItem);
router.put('/items/:productId', c.updateItem);
router.delete('/items/:productId', c.removeItem);
router.delete('/', c.clear);

module.exports = router;
