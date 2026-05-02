// server/routes/sales.js
const router = require('express').Router();
const ctrl = require('../controllers/salesController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.post('/scan', verifyToken, ctrl.scan);
router.post('/complete', verifyToken, ctrl.complete);
router.get('/history', verifyToken, ctrl.getHistory);
router.get('/velocity/:product_id', verifyToken, ctrl.getVelocity);
router.get('/fifo-violations', verifyToken, requireRole('manager'), ctrl.getFIFOViolations);

module.exports = router;
