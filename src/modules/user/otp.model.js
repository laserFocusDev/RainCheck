const mongoose = require('mongoose');
const { OTP_EXPIRY_MINUTES } = require('../../config/env');
 
const otpSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: true,
    index: true,
  },
  otp: {
    type: String,
    required: true,
  },
  attempts: {
    type: Number,
    default: 0,
    max: [5, 'Too many OTP attempts'],
  },
  expiresAt: {
    type: Date,
    required: true,
    // TTL index — MongoDB auto-deletes expired docs
    index: { expires: 0 },
  },
});
 
otpSchema.methods.isExpired = function () {
  return new Date() > this.expiresAt;
};
 
otpSchema.methods.isMaxAttemptsReached = function () {
  return this.attempts >= 5;
};
 
module.exports = mongoose.model('OTP', otpSchema);