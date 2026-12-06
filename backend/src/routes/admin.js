const router = require('express').Router();
const ctrl = require('../controllers/adminController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.use(requireAuth, requireAdmin);

router.get('/records', ctrl.getRecords);
router.post('/records', ctrl.addRecord);
router.put('/records/:id', ctrl.editRecord);
router.patch('/records/:id/archive', ctrl.archiveRecord);

router.get('/feedback', ctrl.getQaFeedback);
router.patch('/feedback/:id', ctrl.markFeedbackReviewed);

router.get('/users', ctrl.getUsersOverview);
router.patch('/users/:id/role', ctrl.updateUserRole);
router.patch('/users/:id/lock', ctrl.toggleUserLock);

module.exports = router;
