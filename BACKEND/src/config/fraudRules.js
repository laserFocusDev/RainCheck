// ─────────────────────────────────────────────────────────────
// fraud.rules.js
// RainCheck — Fraud Detection Rules Configuration
// Defines thresholds and toggles used by fraud.service.js
// ─────────────────────────────────────────────────────────────

/**
 * Maximum payouts allowed per user in a single calendar day.
 * NOTE:
 * Core system already restricts 1 payout/day.
 * This is set higher to detect anomalies (e.g. duplicate payouts).
 */
const MAX_PAYOUTS_PER_DAY = 2;

/**
 * Maximum payouts allowed per user in a rolling 7-day window.
 * Helps detect users exploiting frequent rain events.
 */
const MAX_PAYOUTS_PER_WEEK = 5;

/**
 * When enabled, flags if the same deviceId is used across multiple accounts.
 * NOTE:
 * This is a weak fraud signal — shared devices can be legitimate.
 */
const DEVICE_ID_UNIQUENESS = true;

/**
 * When enabled, flags payouts where user city does not match trigger event city.
 * NOTE:
 * This is strict — may flag legitimate travel cases.
 */
const STRICT_CITY_MATCH = true;

/**
 * Optional: Risk scoring threshold (future-ready).
 * Each fraud signal can contribute to a score.
 * If score >= threshold → mark as suspicious.
 */
const FRAUD_SCORE_THRESHOLD = 3;

/**
 * Optional: City-based payout frequency tuning (future use).
 * Allows different weekly limits per city.
 */
const MAX_PAYOUTS_PER_WEEK_BY_CITY = {
  Mumbai: 6,
  Delhi: 4,
  Bangalore: 5,
};

// ─────────────────────────────────────────────────────────────

module.exports = {
  MAX_PAYOUTS_PER_DAY,
  MAX_PAYOUTS_PER_WEEK,
  DEVICE_ID_UNIQUENESS,
  STRICT_CITY_MATCH,
  FRAUD_SCORE_THRESHOLD,
  MAX_PAYOUTS_PER_WEEK_BY_CITY,
};