const User = require('./user.model');
const OTP = require('./otp.model');
const { generateToken } = require('../../utils/jwt.util');
const { OTP_EXPIRY_MINUTES, NODE_ENV } = require('../../config/env');

// ─── OTP helpers ──────────────────────────────────────────────────────────────

const generateOTP = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

/**
 * In production this would call an SMS gateway (e.g. MSG91, Twilio).
 * For now we mock it and return the OTP in dev mode only.
 */
const sendOTP = async (phone, otp) => {
  if (NODE_ENV !== 'production') {
    console.log(`[MOCK SMS] OTP for ${phone}: ${otp}`);
    return { mocked: true, otp };
  }
  // TODO: integrate SMS provider
  // await smsProvider.send(phone, `Your RainCheck OTP is ${otp}`);
  return { mocked: false };
};

// ─── Fraud-prevention checks ─────────────────────────────────────────────────

const assertNoDuplicates = async ({ phone, upiId, deviceId }) => {
  const [byUpi, byDevice] = await Promise.all([
    User.findOne({ upiId, phone: { $ne: phone } }),
    User.findOne({ deviceId, phone: { $ne: phone } }),
  ]);

  if (byUpi) {
    throw Object.assign(new Error('UPI ID is already linked to another account'), {
      status: 409,
      code: 'UPI_CONFLICT',
    });
  }
  if (byDevice) {
    throw Object.assign(new Error('Device is already linked to another account'), {
      status: 409,
      code: 'DEVICE_CONFLICT',
    });
  }
};

// ─── Service methods ──────────────────────────────────────────────────────────

/**
 * Step 1 of registration — store user details and send OTP.
 * Full registration completes only after OTP is verified.
 */
const initiateRegistration = async ({ name, phone, upiId, city, zone, deviceId }) => {
  // Block if UPI or device is already registered to someone else
  await assertNoDuplicates({ phone, upiId, deviceId });

  // Upsert a "pending" user so the data is held between OTP steps
  await User.findOneAndUpdate(
    { phone },
    { name, upiId, city, zone, deviceId, isVerified: false },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return requestOTP(phone);
};

/**
 * Generate and (mock-)send a fresh OTP for an existing user.
 */
const requestOTP = async (phone) => {
  const otp = generateOTP();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  // Replace any existing OTP for this phone
  await OTP.findOneAndUpdate(
    { phone },
    { otp, attempts: 0, expiresAt },
    { upsert: true, new: true }
  );

  const smsResult = await sendOTP(phone, otp);

  return {
    message: 'OTP sent successfully',
    expiresInMinutes: OTP_EXPIRY_MINUTES,
    ...(NODE_ENV !== 'production' && { _devOtp: smsResult.otp }),
  };
};

/**
 * Verify OTP and issue JWT. Marks user as verified on first success.
 */
const verifyOTP = async (phone, otp) => {
  const otpRecord = await OTP.findOne({ phone });

  if (!otpRecord) {
    throw Object.assign(new Error('No active OTP found. Please request a new one.'), {
      status: 400,
      code: 'OTP_NOT_FOUND',
    });
  }
  if (otpRecord.isMaxAttemptsReached()) {
    await OTP.deleteOne({ phone });
    throw Object.assign(new Error('Too many failed attempts. Please request a new OTP.'), {
      status: 429,
      code: 'OTP_MAX_ATTEMPTS',
    });
  }
  if (otpRecord.isExpired()) {
    await OTP.deleteOne({ phone });
    throw Object.assign(new Error('OTP has expired. Please request a new one.'), {
      status: 400,
      code: 'OTP_EXPIRED',
    });
  }
  if (otpRecord.otp !== otp) {
    await OTP.findOneAndUpdate({ phone }, { $inc: { attempts: 1 } });
    throw Object.assign(new Error('Invalid OTP'), {
      status: 400,
      code: 'OTP_INVALID',
    });
  }

  // OTP valid — clean up and issue token
  await OTP.deleteOne({ phone });

  const user = await User.findOneAndUpdate(
    { phone },
    { isVerified: true, lastLoginAt: new Date() },
    { new: true }
  );

  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const token = generateToken({ userId: user._id, phone: user.phone });

  return {
    message: 'Login successful',
    token,
    user: sanitizeUser(user),
  };
};

/**
 * Fetch a user's own profile (used by authenticated routes).
 */
const getProfile = async (userId) => {
  const user = await User.findById(userId).lean();
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });
  return sanitizeUser(user);
};

// Strip fields that should never leave the server
const sanitizeUser = (user) => {
  const { __v, ...rest } = user.toObject ? user.toObject() : user;
  return rest;
};

module.exports = {
  initiateRegistration,
  requestOTP,
  verifyOTP,
  getProfile,
};