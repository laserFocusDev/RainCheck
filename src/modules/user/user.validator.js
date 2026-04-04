const Joi = require('joi');
 
const phone = Joi.string()
  .pattern(/^\+?[1-9]\d{9,14}$/)
  .required()
  .messages({ 'string.pattern.base': 'Invalid phone number format' });
 
const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  phone,
  upiId: Joi.string()
    .pattern(/^[\w.\-]+@[\w]+$/)
    .required()
    .messages({ 'string.pattern.base': 'Invalid UPI ID format (e.g. name@upi)' }),
  city: Joi.string().min(2).max(100).required(),
  zone: Joi.string().max(100).optional(),
  deviceId: Joi.string().min(8).max(256).required(),
});
 
const requestOtpSchema = Joi.object({ phone });
 
const verifyOtpSchema = Joi.object({
  phone,
  otp: Joi.string().length(6).pattern(/^\d+$/).required(),
});
 
module.exports = { registerSchema, requestOtpSchema, verifyOtpSchema };
 