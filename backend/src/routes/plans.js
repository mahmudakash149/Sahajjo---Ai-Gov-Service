const router = require('express').Router();
const ctrl = require('../controllers/planController');
const { requireAuth } = require('../middleware/auth');

router.post('/generate', requireAuth, ctrl.generatePlan);
router.get('/my', requireAuth, ctrl.listMyPlans);
router.get('/request/:requestId', requireAuth, ctrl.getPlanByRequest);
router.patch('/:planId/steps/:stepId', requireAuth, ctrl.toggleStep);
router.patch('/:planId', requireAuth, ctrl.updatePlanSettings);
router.post('/:planId/complete', requireAuth, ctrl.completePlan);

module.exports = router;
