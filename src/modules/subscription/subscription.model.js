const mongoose = require('mongoose');
const { WEEKLY_PRICE_INR } = require('../../config/subscriptionRules');

/**
 * Status lifecycle:
 *
 *   pending_payment → active → expired
 *                            ↘ cancelled
 *
 * `pending_payment` is reserved for when a real payment gateway is wired in.
 * For now, subscribe() moves straight to `active`.
 */
const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    status: {
      type: String,
      enum: ['pending_payment', 'active', 'expired', 'cancelled'],
      default: 'active',
      index: true,
    },

    // ── Pricing snapshot ───────────────────────────────────────────────────
    // Store what the user paid — don't re-derive it later.
    amountPaid: {
      type: Number,
      required: true,
      default: WEEKLY_PRICE_INR,
    },

    // ── Temporal bounds ────────────────────────────────────────────────────
    subscribedAt: {
      type: Date,
      required: true,
    },

    /**
     * Earliest moment coverage can trigger a payout.
     * = subscribedAt + waiting period (+ possible cutoff shift).
     * Computed in service; stored so trigger module can query it directly.
     */
    coverageStartsAt: {
      type: Date,
      required: true,
      index: true,
    },

    /**
     * When this weekly subscription period ends.
     * After this date the status moves to `expired` (via cron / lazy check).
     */
    currentPeriodEnd: {
      type: Date,
      required: true,
      index: true,
    },

    // ── Renewal chain ──────────────────────────────────────────────────────
    // Points to the previous subscription; enables a full subscription history.
    renewedFrom: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subscription',
      default: null,
    },

    // ── Cancellation ──────────────────────────────────────────────────────
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancellationReason: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

// Compound index: fast lookup of a user's active subscription
subscriptionSchema.index({ userId: 1, status: 1 });

// Compound index: trigger module queries "active subs whose coverage has started"
subscriptionSchema.index({ status: 1, coverageStartsAt: 1, currentPeriodEnd: 1 });

/**
 * Lazily expires the subscription if the period has ended.
 * Called whenever a subscription doc is read from DB.
 * The actual DB write is fire-and-forget.
 */
subscriptionSchema.methods.expireIfDue = async function () {
  if (this.status === 'active' && new Date() > this.currentPeriodEnd) {
    this.status = 'expired';
    await this.save();
  }
  return this;
};

/**
 * Returns a plain status summary safe to send to clients.
 */
subscriptionSchema.methods.toStatusView = function () {
  const now = new Date();
  const waitingPeriodOver = now >= this.coverageStartsAt;

  return {
    id: this._id,
    status: this.status,
    amountPaid: this.amountPaid,
    subscribedAt: this.subscribedAt,
    coverageStartsAt: this.coverageStartsAt,
    currentPeriodEnd: this.currentPeriodEnd,
    coverageState: deriveCoverageState(this, now, waitingPeriodOver),
    renewedFrom: this.renewedFrom,
  };
};

/**
 * Human-readable coverage state for the client:
 *   WAITING       — in 7-day waiting period
 *   INACTIVE      — past waiting, but outside 6–11 PM window
 *   ACTIVE        — currently triggerable
 *   EXPIRED       — subscription period ended
 *   CANCELLED     — user cancelled
 */
const deriveCoverageState = (sub, now, waitingPeriodOver) => {
  if (sub.status === 'expired') return 'EXPIRED';
  if (sub.status === 'cancelled') return 'CANCELLED';
  if (!waitingPeriodOver) return 'WAITING';

  // Waiting period is over — check coverage window (IST)
  const { IST_OFFSET_HOURS, COVERAGE_WINDOW } = require('../../config/subscriptionRules');
  const istHour = new Date(now.getTime() + IST_OFFSET_HOURS * 60 * 60 * 1000).getHours();
  const inWindow = istHour >= COVERAGE_WINDOW.START_HOUR && istHour < COVERAGE_WINDOW.END_HOUR;

  return inWindow ? 'ACTIVE' : 'INACTIVE';
};

module.exports = mongoose.model('Subscription', subscriptionSchema);