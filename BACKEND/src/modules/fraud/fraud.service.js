// ─────────────────────────────────────────────────────────────
// fraud.service.js
// RainCheck — Fraud Detection Service
// ─────────────────────────────────────────────────────────────

const User   = require('../../models/user.model');
const Payout = require('../../models/payout.model');

const {
  MAX_PAYOUTS_PER_DAY,
  MAX_PAYOUTS_PER_WEEK,
  DEVICE_ID_UNIQUENESS,
  STRICT_CITY_MATCH,
  MAX_PAYOUTS_PER_WEEK_BY_CITY,
} = require('../../config/fraudRules');

// ─────────────────────────────────────────────────────────────
// Utility: Get IST-based "now"
// ─────────────────────────────────────────────────────────────
function getNowIST() {
  return new Date(
    new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })
  );
}

// ─────────────────────────────────────────────────────────────
// CHECK 1 — Device Abuse
// ─────────────────────────────────────────────────────────────
async function checkDeviceAbuse(user) {
  if (!DEVICE_ID_UNIQUENESS) return null;
  if (!user.deviceId) return null;

  const duplicate = await User.findOne({
    deviceId: user.deviceId,
    _id: { $ne: user._id },
  }).lean();

  if (duplicate) {
    return `Device ID "${user.deviceId}" is linked to multiple accounts.`;
  }

  return null;
}

// ─────────────────────────────────────────────────────────────
// CHECK 2 — City Mismatch
// ─────────────────────────────────────────────────────────────
function checkCityMismatch(user, triggerEvent) {
  if (!STRICT_CITY_MATCH) return null;

  const userCity  = (user.city || '').trim().toLowerCase();
  const eventCity = (triggerEvent.city || '').trim().toLowerCase();

  if (!userCity || !eventCity) return null;

  if (userCity !== eventCity) {
    return `Event city "${triggerEvent.city}" ≠ user city "${user.city}".`;
  }

  return null;
}

// ─────────────────────────────────────────────────────────────
// CHECK 3 — Payout Frequency (IST-aware)
// ─────────────────────────────────────────────────────────────
async function checkPayoutFrequency(user) {
  const reasons = [];

  const nowIST = getNowIST();

  const startOfDay = new Date(nowIST);
  startOfDay.setHours(0, 0, 0, 0);

  const sevenDaysAgo = new Date(nowIST);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const weeklyLimit =
    (MAX_PAYOUTS_PER_WEEK_BY_CITY &&
      MAX_PAYOUTS_PER_WEEK_BY_CITY[user.city]) ||
    MAX_PAYOUTS_PER_WEEK;

  const baseQuery = {
    userId: user._id,
    status: { $in: ['approved', 'completed'] },
  };

  const [todayCount, weekCount] = await Promise.all([
    Payout.countDocuments({
      ...baseQuery,
      createdAt: { $gte: startOfDay },
    }),
    Payout.countDocuments({
      ...baseQuery,
      createdAt: { $gte: sevenDaysAgo },
    }),
  ]);

  if (todayCount >= MAX_PAYOUTS_PER_DAY) {
    reasons.push(
      `High frequency: ${todayCount} payouts today (limit: ${MAX_PAYOUTS_PER_DAY}).`
    );
  }

  if (weekCount >= weeklyLimit) {
    reasons.push(
      `High frequency: ${weekCount} payouts in last 7 days (limit: ${weeklyLimit}).`
    );
  }

  return reasons;
}

// ─────────────────────────────────────────────────────────────
// CHECK 4 — Duplicate Event Protection (SAFE)
// ─────────────────────────────────────────────────────────────
async function checkDuplicateEvent(user, triggerEvent) {
  const existing = await Payout.findOne({
    userId: user._id,
    triggerEventId: triggerEvent._id,
    status: { $in: ['approved', 'completed'] }, // IMPORTANT
  }).lean();

  if (existing) {
    return `Duplicate payout detected for event ${triggerEvent._id}.`;
  }

  return null;
}

// ─────────────────────────────────────────────────────────────
// MAIN — evaluateFraud
// ─────────────────────────────────────────────────────────────
async function evaluateFraud({ user, payout, triggerEvent }) {
  const reasons = [];

  try {
    const [deviceReason, frequencyReasons, duplicateReason] =
      await Promise.all([
        checkDeviceAbuse(user),
        checkPayoutFrequency(user),
        checkDuplicateEvent(user, triggerEvent),
      ]);

    const cityReason = checkCityMismatch(user, triggerEvent);

    if (deviceReason) reasons.push(deviceReason);
    if (cityReason) reasons.push(cityReason);
    if (duplicateReason) reasons.push(duplicateReason);

    reasons.push(...frequencyReasons);

  } catch (err) {
    reasons.push(`Fraud check failed: ${err.message}`);
  }

  return {
    isSuspicious: reasons.length > 0,
    reasons,
  };
}

module.exports = { evaluateFraud };