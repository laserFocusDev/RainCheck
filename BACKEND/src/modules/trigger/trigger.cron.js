const { WEATHER_POLL_INTERVAL_MINUTES } = require('../../config/env');
const { evaluateAllCities } = require('./trigger.service');

let _cronHandle = null;
let _isRunning  = false;

/**
 * Runs one full trigger evaluation cycle across all cities.
 * All errors are caught — this must never crash the process.
 */
const runEvaluationCycle = async () => {
  if (_isRunning) {
    console.warn('[trigger-cron] Previous evaluation still running — skipping tick');
    return;
  }

  _isRunning = true;
  const startedAt = Date.now();

  try {
    console.log(`[trigger-cron] Evaluation started at ${new Date().toISOString()}`);

    const result   = await evaluateAllCities();
    const elapsed  = ((Date.now() - startedAt) / 1000).toFixed(2);

    const rainyCount = result.cities.filter((c) => !c.skipped && c.rainfallMm >= 0 && c.evaluated > 0).length;

    console.log(
      `[trigger-cron] Done in ${elapsed}s — ` +
      `evaluated: ${result.totalEvaluated} users | ` +
      `approved: ${result.totalApproved} payouts | ` +
      `cities with rain: ${rainyCount}`
    );

    if (result.totalApproved > 0) {
      console.log(`[trigger-cron] 💸 ${result.totalApproved} payout event(s) queued`);
    }
  } catch (err) {
    console.error(`[trigger-cron] Unhandled error: ${err.message}`, err);
  } finally {
    _isRunning = false;
  }
};

/**
 * Starts the trigger cron.
 *
 * Offset: runs 2 minutes AFTER the weather cron interval so fresh
 * readings are always in the DB before evaluation begins.
 *
 * e.g. weather polls at :00, :15, :30, :45
 *      trigger runs  at :02, :17, :32, :47
 */
const startTriggerCron = () => {
  if (_cronHandle) {
    console.warn('[trigger-cron] Already started — ignoring duplicate start');
    return;
  }

  const offsetMs   = 2 * 60 * 1000; // 2-minute offset after weather poll
  const intervalMs = WEATHER_POLL_INTERVAL_MINUTES * 60 * 1000;

  console.log(
    `[trigger-cron] Starting — interval: ${WEATHER_POLL_INTERVAL_MINUTES} min ` +
    `| offset: 2 min after weather poll`
  );

  // First run after initial offset delay
  const firstRunTimer = setTimeout(() => {
    runEvaluationCycle();
    _cronHandle = setInterval(runEvaluationCycle, intervalMs);
    if (_cronHandle.unref) _cronHandle.unref();
  }, offsetMs);

  if (firstRunTimer.unref) firstRunTimer.unref();
};

const stopTriggerCron = () => {
  if (_cronHandle) {
    clearInterval(_cronHandle);
    _cronHandle = null;
    console.log('[trigger-cron] Stopped');
  }
};

module.exports = { startTriggerCron, stopTriggerCron, runEvaluationCycle };