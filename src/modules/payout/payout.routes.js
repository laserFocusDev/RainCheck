const express = require('express');
const router  = express.Router();
const ctrl    = require('./payout.controller');
const { authenticate } = require('../../middlewares/auth.middleware');

router.use(authenticate);

// User-facing
router.get('/me',          ctrl.getMyPayouts);
router.get('/me/summary',  ctrl.getMySummary);

// Internal / admin
router.post('/process',  ctrl.triggerProcessing);
router.post('/recover',  ctrl.triggerRecovery);

module.exports = router;
