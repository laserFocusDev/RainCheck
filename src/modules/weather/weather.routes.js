const express = require('express');
const router  = express.Router();
const ctrl    = require('./weather.controller');
const { authenticate } = require('../../middlewares/auth.middleware');

// Public read endpoints (no auth needed for weather data)
router.get('/',              ctrl.getAllLatest);
router.get('/:city',         ctrl.getCityLatest);
router.get('/:city/history', ctrl.getCityHistory);

// Manual poll trigger — authenticated (for dev convenience)
router.post('/poll', authenticate, ctrl.triggerManualPoll);

module.exports = router;