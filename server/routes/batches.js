// server/routes/batches.js
const router = require('express').Router();
const ctrl = require('../controllers/batchController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/', verifyToken, ctrl.getAll);
router.get('/stats', verifyToken, ctrl.getStats);
router.get('/fifo/:product_id', verifyToken, ctrl.getFIFOBatches);
router.get('/:id', verifyToken, ctrl.getById);
router.post('/', verifyToken, requireRole('manager'), ctrl.create);
router.patch('/:id/status', verifyToken, requireRole('manager'), ctrl.updateStatus);
router.patch('/:id/discount', verifyToken, requireRole('manager'), ctrl.setDiscount);

module.exports = router;
