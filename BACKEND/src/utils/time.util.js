const {
  COVERAGE_WINDOW,
  SUBSCRIPTION_CUTOFF_HOUR,
  WAITING_PERIOD_DAYS,
  SUBSCRIPTION_DURATION_DAYS,
  IST_OFFSET_HOURS,
} = require('../config/subscriptionRules');

/**
 * Returns the current Date object in IST.
 * We shift UTC by +5:30 and work with that "virtual" Date.
 */
const nowIST = () => {
  const utc = new Date();
  return new Date(utc.getTime() + IST_OFFSET_HOURS * 60 * 60 * 1000);
};

/** Current hour in IST (0–23). */
const currentISTHour = () => nowIST().getHours();

/**
 * Returns true if the wall-clock time in IST is past the subscription
 * cutoff for the current day — meaning same-day coverage is no longer
 * allowed for a new subscription.
 *
 * e.g. if cutoff is 16:00 and it is now 17:30 IST → returns true.
 */
const isPastDailyCutoff = () => currentISTHour() >= SUBSCRIPTION_CUTOFF_HOUR;

/**
 * Returns true if we're currently inside the coverage risk window.
 * Used by the trigger module; exposed here so all time logic is colocated.
 */
const isInCoverageWindow = () => {
  const h = currentISTHour();
  return h >= COVERAGE_WINDOW.START_HOUR && h < COVERAGE_WINDOW.END_HOUR;
};

/**
 * Calculates the UTC Date when coverage actually begins for a new
 * subscription taken at `subscribedAt`.
 *
 * Rules:
 *  1. Add WAITING_PERIOD_DAYS.
 *  2. If the subscriber signed up after SUBSCRIPTION_CUTOFF_HOUR (IST),
 *     push the first eligible day forward by 1 so the sub-cutoff rule
 *     also applies to the activation day.
 */
const computeCoverageStartDate = (subscribedAt) => {
  const subIST = new Date(
    subscribedAt.getTime() + IST_OFFSET_HOURS * 60 * 60 * 1000
  );
  const hourAtSubscription = subIST.getHours();

  const extraDays = hourAtSubscription >= SUBSCRIPTION_CUTOFF_HOUR ? 1 : 0;
  const totalWaitDays = WAITING_PERIOD_DAYS + extraDays;

  // Align to midnight IST on the target day
  const coverageStartIST = new Date(subIST);
  coverageStartIST.setDate(subIST.getDate() + totalWaitDays);
  coverageStartIST.setHours(0, 0, 0, 0);

  // Convert back to UTC for storage
  return new Date(coverageStartIST.getTime() - IST_OFFSET_HOURS * 60 * 60 * 1000);
};

/**
 * Calculates the UTC Date when the subscription period ends.
 * Starts from `subscribedAt` + SUBSCRIPTION_DURATION_DAYS, end-of-day IST.
 */
const computeSubscriptionEndDate = (subscribedAt) => {
  const subIST = new Date(
    subscribedAt.getTime() + IST_OFFSET_HOURS * 60 * 60 * 1000
  );
  const endIST = new Date(subIST);
  endIST.setDate(subIST.getDate() + SUBSCRIPTION_DURATION_DAYS);
  endIST.setHours(23, 59, 59, 999);

  return new Date(endIST.getTime() - IST_OFFSET_HOURS * 60 * 60 * 1000);
};

/**
 * Returns true if `sub` has an active subscription that has cleared
 * the waiting period and is currently in the coverage window.
 * Used by the trigger evaluation module.
 */
const isCoverageActive = (sub) => {
  if (!sub || sub.status !== 'active') return false;
  const now = new Date();
  return now >= sub.coverageStartsAt && now <= sub.currentPeriodEnd && isInCoverageWindow();
};

module.exports = {
  nowIST,
  currentISTHour,
  isPastDailyCutoff,
  isInCoverageWindow,
  computeCoverageStartDate,
  computeSubscriptionEndDate,
  isCoverageActive,
};