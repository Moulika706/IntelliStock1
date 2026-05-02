// server/routes/procurement.js
const router = require('express').Router();
const ctrl = require('../controllers/procurementController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/report', verifyToken, requireRole('manager'), ctrl.generateReport);
router.post('/report/save', verifyToken, requireRole('manager'), ctrl.saveReport);
router.get('/reports', verifyToken, requireRole('manager'), ctrl.getSavedReports);
router.get('/reports/:id', verifyToken, requireRole('manager'), ctrl.getReportById);

module.exports = router;
