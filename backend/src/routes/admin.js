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

router.get('/checklists', ctrl.getChecklists);
router.post('/checklists/documents', ctrl.upsertChecklistDocument);
router.put('/checklists/documents/:id', ctrl.upsertChecklistDocument);
router.delete('/checklists/documents/:id', ctrl.deleteChecklistDocument);
router.post('/checklists/fees', ctrl.upsertChecklistFee);
router.put('/checklists/fees/:id', ctrl.upsertChecklistFee);
router.post('/checklists/offices', ctrl.upsertChecklistOffice);
router.put('/checklists/offices/:id', ctrl.upsertChecklistOffice);

router.get('/unverified-questions', ctrl.getUnverifiedQuestions);

module.exports = router;
