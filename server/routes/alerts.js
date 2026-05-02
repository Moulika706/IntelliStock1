// server/routes/alerts.js
const router = require('express').Router();
const ctrl = require('../controllers/alertController');
const { verifyToken } = require('../middleware/auth');

router.get('/expiry', verifyToken, ctrl.getAll);
router.get('/expiry/summary', verifyToken, ctrl.getSummary);
router.get('/expiry/:batch_id', verifyToken, ctrl.getByBatch);
router.post('/expiry/:batch_id/action', verifyToken, ctrl.logAction);

module.exports = router;
