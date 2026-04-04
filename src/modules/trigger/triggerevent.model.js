const mongoose = require('mongoose');

/**
 * TriggerEvent — immutable record of every rainfall trigger evaluation.
 *
 * One document is created per (user × trigger cycle) regardless of whether
 * the evaluation resulted in a payout or was skipped/rejected.
 *
 * This is the source of truth for:
 *  - Payout module: reads `status: 'approved'` events to disburse money
 *  - Audit trail: full decision log with reason codes
 *  - Duplicate guard: checked before creating a new approved event
 *
 * Lifecycle:
 *   approved  → payout module picks it up → moves to payout collection
 *   rejected  → terminal (reason code explains why)
 *   skipped   → terminal (outside window, waiting period, etc.)
 */
const triggerEventSchema = new mongoose.Schema(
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

    // ── Rainfall evidence ─────────────────────────────────────────────────
    rainfallReadingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RainfallReading',
      required: true,
    },

    city: {
      type: String,
      required: true,
      lowercase: true,
      index: true,
    },

    rainfallMm: {
      type: Number,
      required: true,
    },

    // ── Decision ──────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['approved', 'rejected', 'skipped'],
      required: true,
      index: true,
    },

    /**
     * Machine-readable reason code — always set, even on approval.
     *
     * Approval codes:
     *   THRESHOLD_MET
     *
     * Rejection / skip codes:
     *   OUTSIDE_COVERAGE_WINDOW   — not 6–11 PM IST
     *   WAITING_PERIOD_ACTIVE     — coverage hasn't started yet
     *   SUBSCRIPTION_INACTIVE     — sub expired / cancelled
     *   BELOW_THRESHOLD           — rainfall < RAINFALL_THRESHOLD_MM
     *   DUPLICATE_EVENT_TODAY     — already paid out today
     *   STALE_READING             — weather data too old
     */
    reasonCode: {
      type: String,
      required: true,
    },

    // Payout tier matched (e.g. 'light', 'moderate', 'heavy') — null if not approved
    payoutTier: {
      type: String,
      enum: ['light', 'moderate', 'heavy', null],
      default: null,
    },

    // Amount approved for payout in INR — 0 if not approved
    payoutAmountINR: {
      type: Number,
      required: true,
      default: 0,
    },

    // UTC timestamp when the trigger evaluation ran
    evaluatedAt: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },

    // IST date string (YYYY-MM-DD) — used for the per-day duplicate guard
    // Stored explicitly so the query is a simple equality check, not a date range.
    istDateKey: {
      type: String, // e.g. "2024-06-15"
      required: true,
      index: true,
    },
  },
  {
    timestamps: false,       // evaluatedAt is our explicit timestamp
    collection: 'trigger_events',
  }
);

// Duplicate guard: "has this user already been approved today?"
triggerEventSchema.index({ userId: 1, istDateKey: 1, status: 1 });

// Payout module query: all approved events not yet paid
triggerEventSchema.index({ status: 1, evaluatedAt: -1 });

// Per-city audit view
triggerEventSchema.index({ city: 1, evaluatedAt: -1 });

module.exports = mongoose.model('TriggerEvent', triggerEventSchema);