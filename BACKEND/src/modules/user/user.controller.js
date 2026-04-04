const userService = require('./user.service');

/**
 * POST /api/v1/auth/register
 * Body: { name, phone, upiId, city, zone?, deviceId }
 */
const register = async (req, res, next) => {
  try {
    const { name, phone, upiId, city, zone, deviceId } = req.body;
    const result = await userService.initiateRegistration({ name, phone, upiId, city, zone, deviceId });
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/auth/request-otp
 * Body: { phone }
 */
const requestOTP = async (req, res, next) => {
  try {
    const { phone } = req.body;
    const result = await userService.requestOTP(phone);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/auth/verify-otp
 * Body: { phone, otp }
 */
const verifyOTP = async (req, res, next) => {
  try {
    const { phone, otp } = req.body;
    const result = await userService.verifyOTP(phone, otp);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/v1/auth/me
 * Header: Authorization: Bearer <token>
 */
const getProfile = async (req, res, next) => {
  try {
    const user = await userService.getProfile(req.user.userId);
    res.status(200).json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, requestOTP, verifyOTP, getProfile };