const express = require('express');
const router  = express.Router();
const ctrl    = require('./trigger.controller');
const { authenticate } = require('../../middlewares/auth.middleware');

router.use(authenticate);

// User-facing
router.get('/me', ctrl.getMyHistory);

// Internal / admin (authenticate is still enforced)
router.post('/evaluate',       ctrl.manualEvaluate);
router.post('/evaluate/:city', ctrl.evaluateCity);

module.exports = router;