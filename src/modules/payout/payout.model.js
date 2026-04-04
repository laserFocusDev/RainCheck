const mongoose = require('mongoose');

/**
 * Payout — one document per disbursement attempt.
 *
 * Design principles:
 *  - Append-only financial ledger. No document is ever deleted or mutated
 *    beyond status transitions. Every state change is timestamped.
 *  - A payout is always traceable back to exactly one TriggerEvent and
 *    one Subscription. Deleting either of those is a data integrity violation.
 *  - `upiId` is snapshotted at payout time. If the user later changes their
 *    UPI ID, the historical record still shows where the money went.
 *  - `weekKey` (e.g. "2024-W24-mumbai") is stored for O(1) weekly cap queries.
 *
 * Status lifecycle:
 *
 *   queued → processing → completed
 *                       ↘ failed → (retried as new payout doc)
 */
const payoutSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subscription',
      required: true,
    },

    triggerEventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TriggerEvent',
      required: true,
      unique: true, // one payout attempt per trigger event — enforced at DB level
    },

    // ── Payment destination (snapshotted) ─────────────────────────────────
    upiId: {
      type: String,
      required: true,
      trim: true,
    },

    // ── Amount ────────────────────────────────────────────────────────────
    amountINR: {
      type: Number,
      required: true,
      min: 1,
    },

    // ── Status ────────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['queued', 'processing', 'completed', 'failed'],
      default: 'queued',
      index: true,
    },

    // ── Idempotency / reference ────────────────────────────────────────────
    // Unique reference ID sent to the payment provider (or stored for mock).
    // Format: RC-<userId[6]>-<triggerEventId[6]>-<timestamp>
    referenceId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    // ── Weekly cap tracking ───────────────────────────────────────────────
    // ISO week key in format "YYYY-Www" based on IST date at payout time.
    // Used for efficient cap queries: countDocuments({ userId, weekKey, status:'completed' })
    weekKey: {
      type: String, // e.g. "2024-W24"
      required: true,
      index: true,
    },

    // ── Mock payment provider response ────────────────────────────────────
    providerResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    // ── Failure details ───────────────────────────────────────────────────
    failureReason: {
      type: String,
      default: null,
    },

    // ── Timestamps for each state transition ──────────────────────────────
    queuedAt: {
      type: Date,
      default: Date.now,
    },
    processingStartedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
      index: true,
    },
    failedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: false,       // explicit timestamps above
    collection: 'payouts',
  }
);

// Weekly cap query: "how many completed payouts has this user had this week?"
payoutSchema.index({ userId: 1, weekKey: 1, status: 1 });

// Admin / audit: all payouts for a user newest-first
payoutSchema.index({ userId: 1, queuedAt: -1 });

// Stuck payout detection: processing payouts ordered by start time
payoutSchema.index({ status: 1, processingStartedAt: 1 });

module.exports = mongoose.model('Payout', payoutSchema);