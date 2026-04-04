const express = require('express');
const router = express.Router();
const controller = require('./subscription.controller');
const { authenticate } = require('../../middlewares/auth.middleware');
 
// All subscription routes require authentication
router.use(authenticate);
 
router.post('/',        controller.subscribe);
router.get('/me',       controller.getCurrentSubscription);
router.get('/history',  controller.getSubscriptionHistory);
 
module.exports = router;
 