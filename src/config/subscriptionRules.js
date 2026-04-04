/**
 * RainCheck Subscription Business Rules
 *
 * All temporal and financial constants live here.
 * Never hardcode these values in service or model files.
 */

module.exports = {
  // ── Pricing ──────────────────────────────────────────────────────────────
  WEEKLY_PRICE_INR: 79,

  // ── Coverage window (IST, 24h) ────────────────────────────────────────────
  // Coverage is valid only between 18:00 and 23:00 IST
  COVERAGE_WINDOW: {
    START_HOUR: 18, // 6 PM IST
    END_HOUR: 23,   // 11 PM IST
  },

  // ── Subscription cutoff (anti-gaming) ────────────────────────────────────
  // Users MUST subscribe before 16:00 IST for the current day's window to count.
  // Subscribing after 4 PM means coverage begins the NEXT eligible day.
  SUBSCRIPTION_CUTOFF_HOUR: 16, // 4 PM IST

  // ── Waiting period ────────────────────────────────────────────────────────
  // First coverage is available only after this many days from subscription.
  WAITING_PERIOD_DAYS: 7,

  // ── Renewal ───────────────────────────────────────────────────────────────
  SUBSCRIPTION_DURATION_DAYS: 7,

  // ── Timezone ──────────────────────────────────────────────────────────────
  TIMEZONE: 'Asia/Kolkata',
  IST_OFFSET_HOURS: 5.5,
};