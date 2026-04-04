/**
 * payoutRules.js — RainCheck Payout Business Rules
 *
 * All financial limits and payout constants live here.
 * The payout service must never hardcode amounts or caps inline.
 */

module.exports = {
  // ── Fixed payout amount ────────────────────────────────────────────────────
  // Every qualifying rainfall trigger pays exactly this amount, regardless
  // of rainfall intensity. Intensity-based tiering lives in triggerRules.js
  // and is separate from the parametric payout guarantee here.
  PAYOUT_AMOUNT_INR: 500,

  // ── Weekly caps (per user, rolling 7-day IST window) ─────────────────────
  // "Week" is defined as the 7 calendar days ending today (IST), inclusive.
  // This is a rolling window, NOT a Mon–Sun calendar week, so a user who
  // receives a payout on Saturday cannot game a reset by waiting until Monday.
  MAX_PAYOUTS_PER_WEEK: 2,
  MAX_PAYOUT_TOTAL_INR_PER_WEEK: 1000,

  // ── Processing timeouts ────────────────────────────────────────────────────
  // If a payout stays in 'processing' longer than this, it is considered
  // stuck and can be retried or flagged for manual review.
  PROCESSING_TIMEOUT_MINUTES: 10,

  // ── Mock UPI transfer simulation ─────────────────────────────────────────
  // Simulated network latency range for mock disbursements (milliseconds).
  // Keeps development logs realistic without slowing down tests excessively.
  MOCK_TRANSFER_DELAY_MS_MIN: 200,
  MOCK_TRANSFER_DELAY_MS_MAX: 800,

  // ── Mock failure rate ─────────────────────────────────────────────────────
  // Fraction of mock transfers that simulate a transient UPI failure (0–1).
  // Set to 0 in production. Useful for testing retry logic in development.
  MOCK_FAILURE_RATE: 0.05, // 5% simulated failure rate
};
