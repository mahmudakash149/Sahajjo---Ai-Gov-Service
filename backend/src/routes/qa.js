const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const ctrl = require('../controllers/qaController');
const { requireAuth } = require('../middleware/auth');

const qaLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many questions asked. Please wait a few minutes.' },
});

// FR8-FR10: Verified Knowledge Base Q&A Routes
router.post('/ask', requireAuth, qaLimiter, ctrl.askQuestion);
router.get('/history', requireAuth, ctrl.getQaHistory);
router.post('/feedback', requireAuth, ctrl.submitQaFeedback);

module.exports = router;
