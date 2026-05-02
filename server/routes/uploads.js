// server/routes/uploads.js
const router = require('express').Router();
const ctrl = require('../controllers/uploadController');
const { verifyToken, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/inventory', verifyToken, requireRole('manager'), upload.single('file'), ctrl.uploadInventory);
router.post('/billing', verifyToken, requireRole('manager'), upload.single('file'), ctrl.uploadBilling);
router.get('/cleaning-reports', verifyToken, requireRole('manager'), ctrl.getReports);
router.get('/cleaning-reports/:id', verifyToken, requireRole('manager'), ctrl.getReportById);

module.exports = router;
