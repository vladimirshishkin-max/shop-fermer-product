const router = require('express').Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

router.use('/categories', require('./categoryRoutes'));

router.use('/products', require('./productRoutes'));

router.use('/auth', require('./authRoutes'));

router.use(require('./referenceRoutes'));

router.use('/addresses', require('./addressRoutes'));

router.use('/cart', require('./cartRoutes'));

router.use('/favorites', require('./favoriteRoutes'));

router.use('/orders', require('./orderRoutes'));

router.use('/admin', require('./adminRoutes'));

module.exports = router;

  