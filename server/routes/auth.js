// server/routes/auth.js
const router = require('express').Router();
const ctrl = require('../controllers/authController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.post('/register', verifyToken, requireRole('manager'), ctrl.register);
router.post('/login', ctrl.login);
router.get('/me', verifyToken, ctrl.getMe);
router.patch('/location', verifyToken, ctrl.updateLocation);

module.exports = router;
