const { WEATHER_POLL_INTERVAL_MINUTES } = require('../../config/env');
const { processApprovedTriggers, recoverStuckPayouts } = require('./payout.service');

let _payoutCronHandle   = null;
let _recoveryCronHandle = null;
let _isRunning          = false;

// ─── Primary cycle: process approved triggers ─────────────────────────────────

/**
 * Picks up TriggerEvents approved since the last cycle and disburses payouts.
 * Runs 3 minutes after the weather poll (trigger cron runs at +2 min).
 *
 * Timeline per interval:
 *   T+00:00  Weather cron polls all cities
 *   T+02:00  Trigger cron evaluates → writes approved TriggerEvents
 *   T+03:00  Payout cron disburses approved TriggerEvents  ← this
 */
const runPayoutCycle = async () => {
  if (_isRunning) {
    console.warn('[payout-cron] Previous cycle still running — skipping tick');
    return;
  }

  _isRunning = true;
  const startedAt = Date.now();

  try {
    console.log(`[payout-cron] Cycle started at ${new Date().toISOString()}`);

    const result  = await processApprovedTriggers();
    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(2);

    if (result.attempted === 0) {
      console.log(`[payout-cron] No pending payouts (${elapsed}s)`);
    } else {
      console.log(
        `[payout-cron] Done in ${elapsed}s — ` +
        `attempted: ${result.attempted} | ` +
        `succeeded: ${result.succeeded} | ` +
        `failed: ${result.failed} | ` +
        `skipped: ${result.skipped}`
      );
    }
  } catch (err) {
    console.error(`[payout-cron] Unhandled error: ${err.message}`, err);
  } finally {
    _isRunning = false;
  }
};

// ─── Secondary cycle: stuck payout recovery ───────────────────────────────────

/**
 * Runs every 30 minutes to detect and recover payouts stuck in 'processing'.
 * Runs independently of the main payout cycle.
 */
const runRecoveryCycle = async () => {
  try {
    const result = await recoverStuckPayouts();
    if (result.total > 0) {
      console.log(`[payout-cron] Recovery: ${result.recovered}/${result.total} stuck payouts resolved`);
    }
  } catch (err) {
    console.error(`[payout-cron] Recovery error: ${err.message}`, err);
  }
};

// ─── Start / stop ─────────────────────────────────────────────────────────────

const startPayoutCron = () => {
  if (_payoutCronHandle) {
    console.warn('[payout-cron] Already started — ignoring duplicate call');
    return;
  }

  const offsetMs   = 3 * 60 * 1000;  // 3 min after weather poll
  const intervalMs = WEATHER_POLL_INTERVAL_MINUTES * 60 * 1000;
  const recoveryMs = 30 * 60 * 1000; // recovery runs every 30 min

  console.log(
    `[payout-cron] Starting — interval: ${WEATHER_POLL_INTERVAL_MINUTES} min ` +
    `| offset: 3 min | recovery: every 30 min`
  );

  // Primary cycle — offset from start
  const firstRun = setTimeout(() => {
    runPayoutCycle();
    _payoutCronHandle = setInterval(runPayoutCycle, intervalMs);
    if (_payoutCronHandle.unref) _payoutCronHandle.unref();
  }, offsetMs);
  if (firstRun.unref) firstRun.unref();

  // Recovery cycle — first run after 30 min
  _recoveryCronHandle = setInterval(runRecoveryCycle, recoveryMs);
  if (_recoveryCronHandle.unref) _recoveryCronHandle.unref();
};

const stopPayoutCron = () => {
  if (_payoutCronHandle) {
    clearInterval(_payoutCronHandle);
    _payoutCronHandle = null;
  }
  if (_recoveryCronHandle) {
    clearInterval(_recoveryCronHandle);
    _recoveryCronHandle = null;
  }
  console.log('[payout-cron] Stopped');
};

module.exports = { startPayoutCron, stopPayoutCron, runPayoutCycle, runRecoveryCycle };
