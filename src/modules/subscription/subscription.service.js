const Subscription = require('./subscription.model');
const User = require('../user/user.model');
const {
  isPastDailyCutoff,
  computeCoverageStartDate,
  computeSubscriptionEndDate,
} = require('../../utils/time.util');
const { WEEKLY_PRICE_INR, SUBSCRIPTION_CUTOFF_HOUR } = require('../../config/subscriptionRules');

// ─── Error factory ─────────────────────────────────────────────────────────

const fail = (message, status, code) =>
  Object.assign(new Error(message), { status, code });

// ─── Guard: verified user ──────────────────────────────────────────────────

const assertUserVerified = (user) => {
  if (!user) throw fail('User not found.', 404, 'USER_NOT_FOUND');
  if (!user.isVerified) throw fail('Phone number must be verified before subscribing.', 403, 'USER_NOT_VERIFIED');
  if (!user.isActive) throw fail('Account is suspended.', 403, 'USER_SUSPENDED');
};

// ─── Guard: no duplicate active subscription ───────────────────────────────

const assertNoActiveSubscription = async (userId) => {
  const existing = await Subscription.findOne({ userId, status: 'active' }).lean();
  if (existing) {
    throw fail(
      'You already have an active subscription. Renewal is available after it expires.',
      409,
      'SUBSCRIPTION_ALREADY_ACTIVE'
    );
  }
};

// ─── Guard: anti-gaming cutoff ────────────────────────────────────────────
//
// Users cannot subscribe after 4 PM IST and expect same-day coverage.
// This guard blocks subscriptions entirely in the hour immediately before
// the coverage window (4 PM – 6 PM) to prevent last-minute gaming.
//
// Specifically:
//   Before 16:00 IST  → allowed, coverage starts in 7 days from today
//   16:00–17:59 IST   → blocked: too close to tonight's risk window
//   18:00–23:59 IST   → allowed again (tonight's window is already open,
//                        nothing to game; coverage starts in 8 days)
//   00:00–15:59 IST   → allowed normally
//
// The 2-hour block window (16:00–17:59) is the "suspicious zone" where a
// user might subscribe right before rain starts at 6 PM.

const BLOCK_WINDOW_START = SUBSCRIPTION_CUTOFF_HOUR;      // 16
const BLOCK_WINDOW_END   = 18;                             // exclusive

const assertNotInAntiGamingWindow = (nowIST) => {
  const h = nowIST.getHours();
  if (h >= BLOCK_WINDOW_START && h < BLOCK_WINDOW_END) {
    throw fail(
      `Subscriptions are not accepted between ${BLOCK_WINDOW_START}:00 and ${BLOCK_WINDOW_END}:00 IST ` +
      `to ensure fair coverage. Please subscribe before ${BLOCK_WINDOW_START}:00 or after ${BLOCK_WINDOW_END}:00.`,
      422,
      'SUBSCRIPTION_CUTOFF_WINDOW'
    );
  }
};

// ─── Service: subscribe ────────────────────────────────────────────────────

/**
 * Creates a new weekly subscription for `userId`.
 *
 * Business rules enforced (in order):
 *  1. User must exist, be verified, and not suspended.
 *  2. No duplicate active subscription.
 *  3. Cannot subscribe in the 2-hour anti-gaming window (16:00–17:59 IST).
 *  4. Coverage starts after a 7-day waiting period.
 *  5. If subscription was taken after 16:00 IST, an extra day is added to
 *     the waiting period so the cutoff rule applies to the activation day.
 *
 * Payment:
 *  Real UPI / Razorpay integration goes here. For now we assume payment
 *  succeeded and immediately set status = 'active'.
 */
const subscribe = async (userId) => {
  const user = await User.findById(userId);
  assertUserVerified(user);
  await assertNoActiveSubscription(userId);

  const now = new Date();
  // Derive IST time once; pass it into helpers so there's no clock skew
  const { IST_OFFSET_HOURS } = require('../../config/subscriptionRules');
  const nowIST = new Date(now.getTime() + IST_OFFSET_HOURS * 60 * 60 * 1000);

  assertNotInAntiGamingWindow(nowIST);

  const coverageStartsAt  = computeCoverageStartDate(now);
  const currentPeriodEnd  = computeSubscriptionEndDate(now);

  const subscription = await Subscription.create({
    userId,
    status:           'active',
    amountPaid:       WEEKLY_PRICE_INR,
    subscribedAt:     now,
    coverageStartsAt,
    currentPeriodEnd,
  });

  return {
    message: 'Subscription activated successfully.',
    subscription: subscription.toStatusView(),
    notice: buildNotice(nowIST, coverageStartsAt),
  };
};

/**
 * Builds a human-readable notice so the client can show the user
 * exactly when their coverage kicks in.
 */
const buildNotice = (nowIST, coverageStartsAt) => {
  const { IST_OFFSET_HOURS } = require('../../config/subscriptionRules');
  const coverageIST = new Date(
    coverageStartsAt.getTime() + IST_OFFSET_HOURS * 60 * 60 * 1000
  );
  const dateStr = coverageIST.toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric',
  });

  const pastCutoff = nowIST.getHours() >= SUBSCRIPTION_CUTOFF_HOUR;
  const extra = pastCutoff
    ? ' (one extra day added because you subscribed after 4 PM IST)'
    : '';

  return `Coverage begins on ${dateStr} at 6:00 PM IST after the 7-day waiting period${extra}.`;
};

// ─── Service: get current subscription ────────────────────────────────────

/**
 * Returns the most relevant subscription for a user:
 *  - Active subscription if one exists (lazily expires it if overdue).
 *  - Otherwise the most recently expired/cancelled subscription.
 *
 * Used by GET /subscriptions/me.
 */
const getCurrentSubscription = async (userId) => {
  // Prefer active
  let sub = await Subscription.findOne({ userId, status: 'active' }).sort({ subscribedAt: -1 });

  if (sub) {
    await sub.expireIfDue();      // lazy expiry — may flip status to 'expired'
    await sub.save();             // persist if changed
  }

  // Fallback: most recent regardless of status
  if (!sub || sub.status !== 'active') {
    sub = await Subscription.findOne({ userId }).sort({ subscribedAt: -1 });
  }

  if (!sub) {
    return {
      hasSubscription: false,
      message: 'No subscription found. Subscribe to get started.',
    };
  }

  return {
    hasSubscription: true,
    subscription: sub.toStatusView(),
  };
};

// ─── Service: get subscription history ────────────────────────────────────

const getSubscriptionHistory = async (userId, { page = 1, limit = 10 } = {}) => {
  const skip = (page - 1) * limit;
  const [subscriptions, total] = await Promise.all([
    Subscription.find({ userId }).sort({ subscribedAt: -1 }).skip(skip).limit(limit).lean(),
    Subscription.countDocuments({ userId }),
  ]);

  return {
    subscriptions: subscriptions.map((s) => ({
      id: s._id,
      status: s.status,
      amountPaid: s.amountPaid,
      subscribedAt: s.subscribedAt,
      coverageStartsAt: s.coverageStartsAt,
      currentPeriodEnd: s.currentPeriodEnd,
    })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
};

module.exports = {
  subscribe,
  getCurrentSubscription,
  getSubscriptionHistory,
};