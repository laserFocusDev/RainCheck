const express = require('express');
const router = express.Router();
const controller = require('./user.controller');
const { authenticate } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validate.middleware');
const { registerSchema, requestOtpSchema, verifyOtpSchema } = require('./user.validator');

// Public routes
router.post('/register', validate(registerSchema), controller.register);
router.post('/request-otp', validate(requestOtpSchema), controller.requestOTP);
router.post('/verify-otp', validate(verifyOtpSchema), controller.verifyOTP);

// Protected routes
router.get('/me', authenticate, controller.getProfile);

module.exports = router;