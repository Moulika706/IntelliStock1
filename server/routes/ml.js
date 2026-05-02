// server/routes/ml.js
const router = require('express').Router();
const ctrl = require('../controllers/mlController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/predictions', verifyToken, requireRole('manager'), ctrl.getPredictions);
router.post('/trigger', verifyToken, requireRole('manager'), ctrl.triggerInference);
router.get('/model-info', verifyToken, requireRole('manager'), ctrl.getModelInfo);
router.get('/health', ctrl.mlHealth);
router.post('/retrain', verifyToken, requireRole('manager'), ctrl.triggerRetrain);
router.post('/feedback', verifyToken, requireRole('manager'), ctrl.postFeedback);
router.get('/feedback', verifyToken, requireRole('manager'), ctrl.getFeedback);

module.exports = router;
