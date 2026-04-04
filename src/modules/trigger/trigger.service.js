const TriggerEvent   = require('./triggerevent.model');
const Subscription   = require('../subscription/subscription.model');
const RainfallReading = require('../weather/rainfallReading.model');
const User           = require('../user/user.model');
const { isInCoverageWindow } = require('../../utils/time.util');
const { IST_OFFSET_HOURS }   = require('../../config/subscriptionRules');
const {
  RAINFALL_THRESHOLD_MM,
  PAYOUT_TIERS,
  MAX_PAYOUTS_PER_USER_PER_DAY,
  MAX_READING_AGE_MINUTES,
  TRIGGER_LOOKBACK_MINUTES,
} = require('../../config/triggerRules');

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Returns an IST date string "YYYY-MM-DD" for a given UTC Date.
 * Used as the per-day duplicate guard key.
 */
const toISTDateKey = (utcDate) => {
  const ist = new Date(utcDate.getTime() + IST_OFFSET_HOURS * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10); // "2024-06-15"
};

/**
 * Walks PAYOUT_TIERS top-down and returns the first tier whose minMm
 * the reading meets. Returns null if below all tiers.
 */
const matchPayoutTier = (rainfallMm) =>
  PAYOUT_TIERS.find((t) => rainfallMm >= t.minMm) ?? null;

// ─── Per-user evaluation ──────────────────────────────────────────────────────

/**
 * Evaluates whether a single user/subscription should receive a payout
 * for the given rainfall reading.
 *
 * Returns a TriggerEvent document (already persisted).
 *
 * Decision tree (short-circuits on first failing condition):
 *  1. Coverage window check  — must be 6–11 PM IST
 *  2. Subscription active    — status = 'active', within period dates
 *  3. Waiting period clear   — coverageStartsAt <= now
 *  4. Rainfall threshold     — rainfallMm >= RAINFALL_THRESHOLD_MM
 *  5. Payout tier match      — determines amount
 *  6. Duplicate guard        — max 1 approval per user per IST calendar day
 *
 * @param {{ userId, subscriptionId, city, reading }} params
 */
const evaluateUserTrigger = async ({ userId, subscriptionId, city, reading }) => {
  const now       = new Date();
  const istDateKey = toISTDateKey(now);

  const base = {
    userId,
    subscriptionId,
    rainfallReadingId: reading._id,
    city,
    rainfallMm:        reading.rainfallMm,
    evaluatedAt:       now,
    istDateKey,
  };

  // ── 1. Coverage window ────────────────────────────────────────────────────
  if (!isInCoverageWindow()) {
    return TriggerEvent.create({
      ...base,
      status:          'skipped',
      reasonCode:      'OUTSIDE_COVERAGE_WINDOW',
      payoutAmountINR: 0,
    });
  }

  // ── 2 & 3. Subscription validity + waiting period ─────────────────────────
  const sub = await Subscription.findOne({
    _id:    subscriptionId,
    userId,
    status: 'active',
  }).lean();

  if (!sub) {
    return TriggerEvent.create({
      ...base,
      status:          'skipped',
      reasonCode:      'SUBSCRIPTION_INACTIVE',
      payoutAmountINR: 0,
    });
  }

  if (now < sub.coverageStartsAt) {
    return TriggerEvent.create({
      ...base,
      status:          'skipped',
      reasonCode:      'WAITING_PERIOD_ACTIVE',
      payoutAmountINR: 0,
    });
  }

  if (now > sub.currentPeriodEnd) {
    return TriggerEvent.create({
      ...base,
      status:          'skipped',
      reasonCode:      'SUBSCRIPTION_INACTIVE',
      payoutAmountINR: 0,
    });
  }

  // ── 4. Rainfall threshold ─────────────────────────────────────────────────
  if (reading.rainfallMm < RAINFALL_THRESHOLD_MM) {
    return TriggerEvent.create({
      ...base,
      status:          'rejected',
      reasonCode:      'BELOW_THRESHOLD',
      payoutAmountINR: 0,
    });
  }

  // ── 5. Payout tier ────────────────────────────────────────────────────────
  const tier = matchPayoutTier(reading.rainfallMm);
  if (!tier) {
    // Should not happen given threshold guard above, but be defensive
    return TriggerEvent.create({
      ...base,
      status:          'rejected',
      reasonCode:      'BELOW_THRESHOLD',
      payoutAmountINR: 0,
    });
  }

  // ── 6. Duplicate guard ────────────────────────────────────────────────────
  const alreadyPaidToday = await TriggerEvent.countDocuments({
    userId,
    istDateKey,
    status: 'approved',
  });

  if (alreadyPaidToday >= MAX_PAYOUTS_PER_USER_PER_DAY) {
    return TriggerEvent.create({
      ...base,
      status:          'skipped',
      reasonCode:      'DUPLICATE_EVENT_TODAY',
      payoutAmountINR: 0,
    });
  }

  // ── All checks passed → APPROVE ───────────────────────────────────────────
  return TriggerEvent.create({
    ...base,
    status:          'approved',
    reasonCode:      'THRESHOLD_MET',
    payoutTier:      tier.label,
    payoutAmountINR: tier.amountINR,
  });
};

// ─── City-level evaluation (called by cron) ───────────────────────────────────

/**
 * Evaluates all eligible subscribers in a city against its latest reading.
 *
 * Steps:
 *  1. Load the most recent reading for the city.
 *  2. Guard: skip if reading is stale or below threshold.
 *  3. Find all active subscribers in that city whose coverage has started.
 *  4. Evaluate each subscriber individually (duplicate checks happen inside).
 *
 * Returns a summary object the cron logs.
 *
 * @param {string} citySlug
 * @returns {Promise<CityEvalSummary>}
 */
const evaluateCity = async (citySlug) => {
  const city   = citySlug.toLowerCase();
  const now    = new Date();
  const since  = new Date(now.getTime() - TRIGGER_LOOKBACK_MINUTES * 60 * 1000);

  // ── Load latest reading ───────────────────────────────────────────────────
  const reading = await RainfallReading
    .findOne({ city, fetchedAt: { $gte: since } })
    .sort({ fetchedAt: -1 })
    .lean();

  if (!reading) {
    return { city, skipped: true, reason: 'NO_RECENT_READING', evaluated: 0 };
  }

  // ── Stale reading guard ───────────────────────────────────────────────────
  const ageMinutes = (now - reading.fetchedAt) / 60000;
  if (ageMinutes > MAX_READING_AGE_MINUTES) {
    return { city, skipped: true, reason: 'STALE_READING', ageMinutes, evaluated: 0 };
  }

  // ── Fast path: no rain → skip all users, log nothing ─────────────────────
  // We intentionally don't create TriggerEvent docs for dry readings —
  // it would flood the collection. The absence of a record = dry.
  if (reading.rainfallMm < RAINFALL_THRESHOLD_MM) {
    return {
      city,
      skipped:     false,
      reason:      'BELOW_THRESHOLD',
      rainfallMm:  reading.rainfallMm,
      evaluated:   0,
      approved:    0,
      rejected:    0,
    };
  }

  // ── Find eligible subscribers in this city ────────────────────────────────
  // Join User (for city) → Subscription (for status/dates)
  // We only load fields the evaluator needs — no full doc bloat.
  const eligibleUsers = await User.find({
    city: { $regex: new RegExp(`^${city}$`, 'i') },
    isVerified: true,
    isActive:   true,
  }).select('_id').lean();

  if (!eligibleUsers.length) {
    return { city, skipped: false, rainfallMm: reading.rainfallMm, evaluated: 0, approved: 0, rejected: 0 };
  }

  const userIds = eligibleUsers.map((u) => u._id);

  const activeSubs = await Subscription.find({
    userId:          { $in: userIds },
    status:          'active',
    coverageStartsAt: { $lte: now },
    currentPeriodEnd: { $gte: now },
  }).select('_id userId').lean();

  if (!activeSubs.length) {
    return { city, skipped: false, rainfallMm: reading.rainfallMm, evaluated: 0, approved: 0, rejected: 0 };
  }

  // ── Evaluate each subscriber ──────────────────────────────────────────────
  const results = await Promise.all(
    activeSubs.map(({ _id: subscriptionId, userId }) =>
      evaluateUserTrigger({ userId, subscriptionId, city, reading })
    )
  );

  const approved = results.filter((r) => r.status === 'approved').length;
  const rejected = results.filter((r) => r.status === 'rejected').length;
  const skippedCount = results.filter((r) => r.status === 'skipped').length;

  return {
    city,
    skipped:    false,
    rainfallMm: reading.rainfallMm,
    readingId:  reading._id,
    evaluated:  results.length,
    approved,
    rejected,
    skippedUsers: skippedCount,
  };
};

// ─── Evaluate all cities (called by cron) ─────────────────────────────────────

/**
 * Runs evaluateCity for every registered city in sequence.
 * Sequential (not parallel) to avoid hammering the DB with concurrent
 * per-city aggregations during the same cron tick.
 */
const evaluateAllCities = async () => {
  const { getAllSlugs } = require('../../config/cities');
  const slugs = getAllSlugs();

  const summaries = [];
  for (const slug of slugs) {
    const summary = await evaluateCity(slug);
    summaries.push(summary);
  }

  const totalApproved = summaries.reduce((s, c) => s + (c.approved ?? 0), 0);
  const totalEvaluated = summaries.reduce((s, c) => s + (c.evaluated ?? 0), 0);

  return { cities: summaries, totalEvaluated, totalApproved };
};

// ─── Query helpers (for routes) ───────────────────────────────────────────────

/**
 * Returns a user's trigger event history, newest first.
 */
const getUserTriggerHistory = async (userId, { page = 1, limit = 20 } = {}) => {
  const skip = (page - 1) * limit;
  const [events, total] = await Promise.all([
    TriggerEvent.find({ userId })
      .sort({ evaluatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-__v')
      .lean(),
    TriggerEvent.countDocuments({ userId }),
  ]);

  return {
    events,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
};

/**
 * Returns pending approved events (status=approved) not yet handed to
 * the payout module. Called by payout service.
 *
 * @param {number} limitDocs   Safety cap to prevent runaway batches
 */
const getPendingApprovedEvents = async (limitDocs = 500) =>
  TriggerEvent.find({ status: 'approved' })
    .sort({ evaluatedAt: 1 }) // oldest first → FIFO payout order
    .limit(limitDocs)
    .lean();

/**
 * Marks a trigger event as handed off to the payout module by updating
 * its status. Called by payout service after it creates a Payout record.
 *
 * We don't delete events — the audit trail must be immutable.
 * Instead we add a `handedOffAt` field and change status to 'processing'.
 */
const markEventHandedOff = async (triggerEventId) =>
  TriggerEvent.findByIdAndUpdate(
    triggerEventId,
    { status: 'processing', handedOffAt: new Date() },
    { new: true }
  );

module.exports = {
  evaluateAllCities,
  evaluateCity,
  evaluateUserTrigger,
  getUserTriggerHistory,
  getPendingApprovedEvents,
  markEventHandedOff,
};