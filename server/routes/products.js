// server/routes/products.js
const router = require('express').Router();
const ctrl = require('../controllers/productController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, ctrl.getAll);
router.get('/categories', verifyToken, ctrl.getCategories);
router.get('/:id', verifyToken, ctrl.getById);
router.post('/', verifyToken, requireRole('manager'), ctrl.create);
router.put('/:id', verifyToken, requireRole('manager'), ctrl.update);

module.exports = router;
