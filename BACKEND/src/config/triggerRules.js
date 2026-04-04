/**
 * triggerRules.js — RainCheck Payout Trigger Configuration
 *
 * Single source of truth for all rainfall trigger and payout logic.
 *
 * WHY CITY-SPECIFIC OVERRIDES EXIST:
 * Rainfall patterns vary significantly across Indian cities. A city like
 * Mumbai receives intense, concentrated monsoon bursts where even 2.5mm/hr
 * is routine and unlikely to disrupt deliveries. In contrast, Delhi or
 * Bangalore rarely see heavy rain, so the same 2.5mm reading represents a
 * genuinely disruptive event. City multipliers let us calibrate thresholds
 * and payout amounts to local climate baselines without duplicating the
 * entire rule set per city.
 *
 * HOW MULTIPLIERS AFFECT PAYOUTS:
 * - thresholdMultiplier: scales RAINFALL_THRESHOLD_MM for the city.
 *     multiplier > 1 → city needs MORE rain before a trigger fires (less sensitive).
 *     multiplier < 1 → city triggers at LESS rain (more sensitive).
 *
 * - payoutMultiplier: scales every tier's amountINR for the city.
 *     multiplier > 1 → higher payouts (city has greater earnings impact per rain event).
 *     multiplier < 1 → lower payouts (rain is frequent; smaller relative impact).
 *
 * Example:
 *   Global threshold = 2.5mm,  Mumbai thresholdMultiplier = 1.4
 *   → Mumbai only triggers at 2.5 × 1.4 = 3.5mm
 *
 *   Global light tier = ₹100,  Mumbai payoutMultiplier = 0.9
 *   → Mumbai light payout = ₹100 × 0.9 = ₹90
 */

// ─── Global Rules ─────────────────────────────────────────────────────────────

/**
 * Minimum mm of rainfall in the last 1 hour for a trigger to be considered.
 * Readings below this are treated as drizzle/noise and skipped entirely.
 * City thresholdMultipliers are applied on top of this base value.
 */
const RAINFALL_THRESHOLD_MM = 2.5;

/**
 * Tiered payout structure ordered highest → lowest.
 * getEffectiveRules() walks this top-down and returns the first matching tier.
 * amountINR values here are global baselines; city payoutMultipliers scale them.
 */
const PAYOUT_TIERS = [
  {
    label:     'heavy',
    minMm:     15.0,   // ≥ 15mm/hr — significant disruption, near-impossible to work
    amountINR: 200,
  },
  {
    label:     'moderate',
    minMm:     7.5,    // ≥ 7.5mm/hr — meaningful rain, most riders will stop
    amountINR: 150,
  },
  {
    label:     'light',
    minMm:     2.5,    // ≥ 2.5mm/hr — light but genuine rain, earnings impact confirmed
    amountINR: 100,
  },
];

/**
 * Hard cap on approved payout events per user per IST calendar day.
 * Prevents multiple triggers firing across back-to-back cron polls
 * during a single prolonged rain episode.
 */
const MAX_PAYOUTS_PER_USER_PER_DAY = 1;

/**
 * If the most recent weather reading for a city is older than this (in minutes),
 * skip all trigger evaluations for that city. Stale data likely indicates a
 * broken pipeline rather than a genuine dry spell.
 */
const MAX_READING_AGE_MINUTES = 30;

/**
 * How far back (in minutes) to search for qualifying rainfall readings
 * during a trigger evaluation cycle. Should be ≥ WEATHER_POLL_INTERVAL_MINUTES
 * to ensure no poll window is ever skipped.
 */
const TRIGGER_LOOKBACK_MINUTES = 20;

// ─── City-Specific Overrides ──────────────────────────────────────────────────

/**
 * Per-city rule overrides keyed by lowercase city slug.
 * Only supply the fields that deviate from global defaults.
 * Cities not listed here receive unmodified global rules.
 *
 * Tuning guidance:
 *   - High-rainfall coastal cities (Mumbai, Chennai): raise thresholdMultiplier
 *     so routine monsoon drizzle doesn't flood the payout queue.
 *   - Low-rainfall or inland cities (Delhi, Bangalore): keep multipliers near 1.0
 *     or lower threshold slightly so genuine events are caught.
 *   - Earnings impact can also vary: adjust payoutMultiplier if data shows
 *     riders in a city lose proportionally more/less income per rain event.
 */
const CITY_RULES = {
  mumbai: {
    // Mumbai's monsoon is intense and prolonged. Routine rainfall is higher
    // than most cities, so we raise the trigger bar to avoid routine drizzle
    // flooding the payout queue. Payouts are slightly reduced for the same
    // reason — rain is a near-daily occurrence in peak monsoon season.
    thresholdMultiplier: 1.4,  // triggers at 2.5 × 1.4 = 3.5mm
    payoutMultiplier:    0.9,  // light tier → ₹90, moderate → ₹135, heavy → ₹180
  },

  delhi: {
    // Delhi receives moderate rainfall concentrated in Jul–Sep.
    // Outside monsoon, any meaningful rainfall is unusual and highly disruptive.
    // Global defaults are appropriate; slight payout uplift reflects that
    // Delhi riders have fewer rainy days priced into their earnings expectations.
    thresholdMultiplier: 1.0,  // global threshold unchanged (2.5mm)
    payoutMultiplier:    1.1,  // light tier → ₹110, moderate → ₹165, heavy → ₹220
  },

  bangalore: {
    // Bangalore has unpredictable, localised convective rain — heavy bursts
    // that start and stop quickly. Threshold is slightly lowered to ensure
    // fast-moving storms (which may clear before the next poll) are still caught.
    // Payout is at global rate; frequency is medium so no adjustment needed.
    thresholdMultiplier: 0.9,  // triggers at 2.5 × 0.9 = 2.25mm
    payoutMultiplier:    1.0,  // global payout amounts unchanged
  },

  chennai: {
    // Chennai's northeast monsoon (Oct–Dec) delivers prolonged, heavy rain.
    // Similar to Mumbai: raise threshold to filter routine events, small payout
    // reduction reflects higher base frequency.
    thresholdMultiplier: 1.3,  // triggers at 2.5 × 1.3 = 3.25mm
    payoutMultiplier:    0.95, // marginal reduction — rain is common but still impactful
  },

  hyderabad: {
    // Hyderabad sees moderate monsoon with occasional heavy spells.
    // Globally calibrated defaults work well; slight payout uplift for city
    // where gig economy density is high and rider alternatives are limited.
    thresholdMultiplier: 1.0,
    payoutMultiplier:    1.05,
  },

  kolkata: {
    // Kolkata pre-monsoon thunderstorms and monsoon rainfall are both
    // significant. Threshold raised slightly; payouts at global rate.
    thresholdMultiplier: 1.2,  // triggers at 2.5 × 1.2 = 3.0mm
    payoutMultiplier:    1.0,
  },

  pune: {
    // Pune has a sharp, localised monsoon with quick heavy bursts.
    // Lower threshold catches fast-moving events before the next poll cycle.
    thresholdMultiplier: 0.95, // triggers at 2.5 × 0.95 = 2.375mm
    payoutMultiplier:    1.0,
  },
};

// ─── Default multipliers (applied when a city has no override entry) ──────────

const DEFAULT_CITY_MULTIPLIERS = {
  thresholdMultiplier: 1.0,
  payoutMultiplier:    1.0,
};

// ─── Helper: getEffectiveRules(city) ─────────────────────────────────────────

/**
 * Returns the fully merged rule set for a given city.
 *
 * Merges global constants with city-specific multipliers to produce
 * concrete, ready-to-use values. Pure function — no async, no I/O.
 *
 * @param   {string} city  Lowercase city slug, e.g. "mumbai"
 * @returns {EffectiveRules}
 *
 * @example
 *   const rules = getEffectiveRules('mumbai');
 *   // rules.rainfallThresholdMm → 3.5
 *   // rules.payoutTiers[2].amountINR → 90  (light tier × 0.9)
 *   // rules.maxPayoutsPerUserPerDay → 1
 */
const getEffectiveRules = (city) => {
  const slug      = (city || '').toLowerCase().trim();
  const overrides = CITY_RULES[slug] || DEFAULT_CITY_MULTIPLIERS;

  const { thresholdMultiplier, payoutMultiplier } = {
    ...DEFAULT_CITY_MULTIPLIERS,
    ...overrides,
  };

  return {
    // ── Adjusted threshold ───────────────────────────────────────────────
    rainfallThresholdMm: parseFloat(
      (RAINFALL_THRESHOLD_MM * thresholdMultiplier).toFixed(4)
    ),

    // ── Adjusted payout tiers (original tier order preserved) ────────────
    payoutTiers: PAYOUT_TIERS.map((tier) => ({
      label:     tier.label,
      minMm:     tier.minMm,
      amountINR: Math.round(tier.amountINR * payoutMultiplier),
    })),

    // ── Global constants (unchanged per city) ────────────────────────────
    maxPayoutsPerUserPerDay: MAX_PAYOUTS_PER_USER_PER_DAY,
    maxReadingAgeMinutes:    MAX_READING_AGE_MINUTES,
    triggerLookbackMinutes:  TRIGGER_LOOKBACK_MINUTES,

    // ── Multipliers (exposed for logging / audit) ─────────────────────────
    _meta: {
      city:                slug || 'unknown',
      thresholdMultiplier,
      payoutMultiplier,
      isDefaultCity:       !CITY_RULES[slug],
    },
  };
};

// ─── Exports ──────────────────────────────────────────────────────────────────

module.exports = {
  // Raw global constants — use when you need the baseline values directly
  RAINFALL_THRESHOLD_MM,
  PAYOUT_TIERS,
  MAX_PAYOUTS_PER_USER_PER_DAY,
  MAX_READING_AGE_MINUTES,
  TRIGGER_LOOKBACK_MINUTES,

  // City overrides registry — useful for admin endpoints / introspection
  CITY_RULES,

  // Primary export for all trigger evaluation logic
  getEffectiveRules,
};