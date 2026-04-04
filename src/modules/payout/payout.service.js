const Payout       = require('./payout.model');
const User         = require('../user/user.model');
const Subscription = require('../subscription/subscription.model');
const { getPendingApprovedEvents, markEventHandedOff } = require('../trigger/trigger.service');
const { initiateTransfer, queryTransferStatus }        = require('./upi.adapter');
const { isInCoverageWindow, nowIST }                   = require('../../utils/time.util');
const { IST_OFFSET_HOURS }                             = require('../../config/subscriptionRules');
const {
  PAYOUT_AMOUNT_INR,
  MAX_PAYOUTS_PER_WEEK,
  MAX_PAYOUT_TOTAL_INR_PER_WEEK,
  PROCESSING_TIMEOUT_MINUTES,
} = require('../../config/payoutRules');

// ─── Key helpers ──────────────────────────────────────────────────────────────

/**
 * Returns an ISO week key "YYYY-Www" for a given UTC date, in IST.
 * e.g. 2024-W24
 *
 * Uses ISO 8601 week numbering (Mon = day 1, week 1 = week containing Jan 4).
 * Stored on each payout doc so weekly cap queries are a simple equality check.
 */
const toISTWeekKey = (utcDate) => {
  const ist = new Date(utcDate.getTime() + IST_OFFSET_HOURS * 60 * 60 * 1000);

  // ISO week: find Thursday of current week, then compute week number
  const day       = ist.getDay() || 7;                          // Sun=0 → 7
  const thursday  = new Date(ist);
  thursday.setDate(ist.getDate() + 4 - day);                    // nearest Thursday
  const yearStart = new Date(thursday.getFullYear(), 0, 1);
  const weekNo    = Math.ceil(((thursday - yearStart) / 86400000 + 1) / 7);
  const year      = thursday.getFullYear();

  return `${year}-W${String(weekNo).padStart(2, '0')}`;
};

/**
 * Generates a human-readable idempotency reference.
 * Format: RC-<userId[6]>-<triggerEventId[6]>-<ms timestamp>
 */
const buildReferenceId = (userId, triggerEventId) =>
  `RC-${String(userId).slice(-6).toUpperCase()}-${String(triggerEventId).slice(-6).toUpperCase()}-${Date.now()}`;

// ─── Weekly cap checks ────────────────────────────────────────────────────────

/**
 * Returns this user's completed payout count and total amount for the
 * current ISO week (IST).
 *
 * Uses `weekKey` index — no date range scan needed.
 */
const getWeeklyPayoutSummary = async (userId) => {
  const weekKey = toISTWeekKey(new Date());

  const completedThisWeek = await Payout.find({
    userId,
    weekKey,
    status: 'completed',
  }).select('amountINR').lean();

  return {
    weekKey,
    count:    completedThisWeek.length,
    totalINR: completedThisWeek.reduce((s, p) => s + p.amountINR, 0),
  };
};

/**
 * Throws if the user has hit either weekly cap.
 * Called before creating each payout.
 */
const assertWeeklyCapsNotExceeded = async (userId) => {
  const { count, totalINR, weekKey } = await getWeeklyPayoutSummary(userId);

  if (count >= MAX_PAYOUTS_PER_WEEK) {
    throw Object.assign(
      new Error(`Weekly payout limit reached (${MAX_PAYOUTS_PER_WEEK} payouts per week).`),
      { status: 429, code: 'WEEKLY_COUNT_LIMIT', weekKey, count }
    );
  }

  if (totalINR + PAYOUT_AMOUNT_INR > MAX_PAYOUT_TOTAL_INR_PER_WEEK) {
    throw Object.assign(
      new Error(`Weekly payout amount limit of ₹${MAX_PAYOUT_TOTAL_INR_PER_WEEK} would be exceeded.`),
      { status: 429, code: 'WEEKLY_AMOUNT_LIMIT', weekKey, totalINR }
    );
  }
};

// ─── Eligibility checks ───────────────────────────────────────────────────────

/**
 * Full eligibility gate before any disbursement.
 * Returns { user, subscription } if all checks pass; throws otherwise.
 *
 * Checks (in order):
 *  1. Coverage window — must be 6–11 PM IST
 *  2. User exists, is verified and active
 *  3. Active subscription within its period
 *  4. Waiting period cleared (coverageStartsAt <= now)
 *  5. Weekly caps not exceeded
 */
const assertEligible = async (userId, subscriptionId) => {
  // 1. Coverage window
  if (!isInCoverageWindow()) {
    throw Object.assign(
      new Error('Payouts only process during the coverage window (6–11 PM IST).'),
      { status: 422, code: 'OUTSIDE_COVERAGE_WINDOW' }
    );
  }

  // 2. User
  const user = await User.findById(userId).select('name upiId isVerified isActive').lean();
  if (!user)           throw Object.assign(new Error('User not found.'),          { status: 404, code: 'USER_NOT_FOUND' });
  if (!user.isVerified) throw Object.assign(new Error('User is not verified.'),    { status: 403, code: 'USER_NOT_VERIFIED' });
  if (!user.isActive)   throw Object.assign(new Error('User account is suspended.'), { status: 403, code: 'USER_SUSPENDED' });

  // 3 & 4. Subscription
  const now = new Date();
  const sub = await Subscription.findOne({
    _id:    subscriptionId,
    userId,
    status: 'active',
  }).lean();

  if (!sub) {
    throw Object.assign(
      new Error('No active subscription found.'),
      { status: 403, code: 'SUBSCRIPTION_INACTIVE' }
    );
  }
  if (now < sub.coverageStartsAt) {
    throw Object.assign(
      new Error('Coverage waiting period has not completed yet.'),
      { status: 403, code: 'WAITING_PERIOD_ACTIVE' }
    );
  }
  if (now > sub.currentPeriodEnd) {
    throw Object.assign(
      new Error('Subscription period has ended.'),
      { status: 403, code: 'SUBSCRIPTION_EXPIRED' }
    );
  }

  // 5. Weekly caps
  await assertWeeklyCapsNotExceeded(userId);

  return { user, subscription: sub };
};

// ─── Core disbursement ────────────────────────────────────────────────────────

/**
 * Creates a Payout record and sends the UPI transfer.
 * Called once per approved TriggerEvent.
 *
 * This function is the atomic unit of a payout:
 *  1. Insert payout doc (status: queued) — idempotent via triggerEventId unique index
 *  2. Move to 'processing'
 *  3. Call UPI adapter
 *  4. Move to 'completed' or 'failed'
 *  5. Mark TriggerEvent as handed off
 *
 * If step 1 throws a duplicate key error, the payout was already created
 * for this trigger — we return the existing record rather than double-paying.
 */
const disbursePayout = async ({ triggerEvent, user, subscription }) => {
  const { _id: triggerEventId, userId, subscriptionId, rainfallMm, city } = triggerEvent;
  const now     = new Date();
  const weekKey = toISTWeekKey(now);
  const referenceId = buildReferenceId(userId, triggerEventId);

  // ── Create payout record (idempotency guard) ───────────────────────────
  let payout;
  try {
    payout = await Payout.create({
      userId,
      subscriptionId,
      triggerEventId,
      upiId:     user.upiId,
      amountINR: PAYOUT_AMOUNT_INR,
      status:    'queued',
      referenceId,
      weekKey,
      queuedAt:  now,
    });
  } catch (err) {
    if (err.code === 11000) {
      // Duplicate triggerEventId — already queued or processed
      payout = await Payout.findOne({ triggerEventId }).lean();
      console.warn(`[payout] Duplicate payout attempt for trigger ${triggerEventId} — returning existing record`);
      return payout;
    }
    throw err;
  }

  // ── Move to processing ─────────────────────────────────────────────────
  await Payout.findByIdAndUpdate(payout._id, {
    status:              'processing',
    processingStartedAt: new Date(),
  });

  // ── Initiate UPI transfer ─────────────────────────────────────────────
  let transferResult;
  try {
    transferResult = await initiateTransfer({
      referenceId,
      upiId:     user.upiId,
      amountINR: PAYOUT_AMOUNT_INR,
      userId:    String(userId),
    });
  } catch (err) {
    // Adapter threw (network crash, not a soft failure)
    transferResult = {
      success:      false,
      errorCode:    'ADAPTER_EXCEPTION',
      errorMessage: err.message,
    };
  }

  // ── Finalise payout status ────────────────────────────────────────────
  if (transferResult.success) {
    payout = await Payout.findByIdAndUpdate(
      payout._id,
      {
        status:           'completed',
        completedAt:      new Date(),
        providerResponse: transferResult,
        failureReason:    null,
      },
      { new: true }
    ).lean();

    console.log(
      `[payout] ✅ ₹${PAYOUT_AMOUNT_INR} → ${user.upiId} | ref: ${referenceId} | ` +
      `city: ${city} | rain: ${rainfallMm}mm`
    );
  } else {
    payout = await Payout.findByIdAndUpdate(
      payout._id,
      {
        status:           'failed',
        failedAt:         new Date(),
        providerResponse: transferResult,
        failureReason:    `${transferResult.errorCode}: ${transferResult.errorMessage}`,
      },
      { new: true }
    ).lean();

    console.error(
      `[payout] ❌ Failed for ${user.upiId} | ref: ${referenceId} | ` +
      `reason: ${transferResult.errorCode}`
    );
  }

  // ── Hand off trigger event ────────────────────────────────────────────
  // Mark regardless of success/failure — the trigger is consumed either way.
  // Failed payouts are retried by processPendingPayouts(), not re-triggered.
  await markEventHandedOff(triggerEventId);

  return payout;
};

// ─── Batch processor (called by cron) ────────────────────────────────────────

/**
 * Picks up all approved TriggerEvents and attempts to disburse each one.
 *
 * This is the main entry point called by the payout cron after each
 * trigger evaluation cycle. It:
 *  1. Fetches pending approved events
 *  2. Runs eligibility checks per user (caps may have filled since approval)
 *  3. Calls disbursePayout for each eligible event
 *
 * Errors are caught per-payout so one failure doesn't abort the batch.
 *
 * @returns {{ attempted, succeeded, failed, skipped }}
 */
const processApprovedTriggers = async () => {
  const pendingEvents = await getPendingApprovedEvents(500);

  if (!pendingEvents.length) {
    return { attempted: 0, succeeded: 0, failed: 0, skipped: 0 };
  }

  let succeeded = 0, failed = 0, skipped = 0;

  for (const triggerEvent of pendingEvents) {
    try {
      const { user, subscription } = await assertEligible(
        triggerEvent.userId,
        triggerEvent.subscriptionId
      );

      const payout = await disbursePayout({ triggerEvent, user, subscription });

      if (payout.status === 'completed') succeeded++;
      else failed++;

    } catch (err) {
      // Eligibility check failed — skip without creating a payout doc
      skipped++;
      console.warn(
        `[payout] Skipped trigger ${triggerEvent._id} for user ${triggerEvent.userId}: ` +
        `${err.code || err.message}`
      );
      // Still mark trigger as handed off so it doesn't loop forever
      await markEventHandedOff(triggerEvent._id).catch(() => {});
    }
  }

  return {
    attempted: pendingEvents.length,
    succeeded,
    failed,
    skipped,
  };
};

// ─── Stuck payout recovery ────────────────────────────────────────────────────

/**
 * Finds payouts stuck in 'processing' beyond PROCESSING_TIMEOUT_MINUTES
 * and queries the provider for their actual status.
 *
 * Called by the payout cron as a secondary sweep.
 */
const recoverStuckPayouts = async () => {
  const cutoff = new Date(Date.now() - PROCESSING_TIMEOUT_MINUTES * 60 * 1000);

  const stuckPayouts = await Payout.find({
    status:              'processing',
    processingStartedAt: { $lt: cutoff },
  }).lean();

  if (!stuckPayouts.length) return { recovered: 0 };

  let recovered = 0;

  for (const payout of stuckPayouts) {
    try {
      const statusResult = await queryTransferStatus(payout.referenceId);

      if (statusResult.status === 'completed') {
        await Payout.findByIdAndUpdate(payout._id, {
          status:           'completed',
          completedAt:      new Date(),
          providerResponse: statusResult,
        });
        recovered++;
        console.log(`[payout] Recovered stuck payout ${payout._id} → completed`);
      } else if (statusResult.status === 'failed') {
        await Payout.findByIdAndUpdate(payout._id, {
          status:        'failed',
          failedAt:      new Date(),
          failureReason: 'Recovered from stuck state — provider confirmed failure',
        });
        console.warn(`[payout] Recovered stuck payout ${payout._id} → failed`);
      }
      // 'pending' — still processing at provider, leave as-is
    } catch (err) {
      console.error(`[payout] Could not recover stuck payout ${payout._id}: ${err.message}`);
    }
  }

  return { recovered, total: stuckPayouts.length };
};

// ─── Query helpers (for routes) ───────────────────────────────────────────────

/**
 * Returns a user's payout history, newest first.
 */
const getUserPayoutHistory = async (userId, { page = 1, limit = 20 } = {}) => {
  const skip = (page - 1) * limit;
  const [payouts, total] = await Promise.all([
    Payout.find({ userId })
      .sort({ queuedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-providerResponse -__v')
      .lean(),
    Payout.countDocuments({ userId }),
  ]);

  return {
    payouts,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
};

/**
 * Returns the user's weekly payout summary — useful for the app dashboard.
 */
const getUserWeeklySummary = async (userId) => {
  const summary = await getWeeklyPayoutSummary(userId);
  return {
    ...summary,
    remainingPayouts: Math.max(0, MAX_PAYOUTS_PER_WEEK - summary.count),
    remainingAmountINR: Math.max(0, MAX_PAYOUT_TOTAL_INR_PER_WEEK - summary.totalINR),
    maxPayoutsPerWeek: MAX_PAYOUTS_PER_WEEK,
    maxAmountPerWeekINR: MAX_PAYOUT_TOTAL_INR_PER_WEEK,
  };
};

module.exports = {
  processApprovedTriggers,
  recoverStuckPayouts,
  getUserPayoutHistory,
  getUserWeeklySummary,
  // Exported for testing
  assertEligible,
  getWeeklyPayoutSummary,
  toISTWeekKey,
};
