const router = require('express').Router();

const orderController = require('../controllers/adminOrderController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate);
router.use(requireRole('admin'));

router.get('/orders', orderController.list);
router.get('/orders/:id', orderController.getOne);
router.patch('/orders/:id/status', orderController.updateStatus);

module.exports = router;