const { WEATHER_POLL_INTERVAL_MINUTES, NODE_ENV } = require('../../config/env');
const { pollAllCities } = require('./weather.service');

let _cronHandle   = null;
let _isRunning    = false; // guard against overlapping runs

/**
 * Executes a single poll cycle.
 * All errors are caught here — the cron must never crash the process.
 */
const runPollCycle = async () => {
  if (_isRunning) {
    console.warn('[weather-cron] Previous poll still running — skipping this tick');
    return;
  }

  _isRunning = true;
  const startedAt = Date.now();

  try {
    console.log(`[weather-cron] Poll started at ${new Date().toISOString()}`);
    const summary = await pollAllCities();
    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(2);

    console.log(
      `[weather-cron] Poll complete in ${elapsed}s — ` +
      `${summary.succeeded}/${summary.total} cities OK` +
      (summary.failed > 0 ? ` | ${summary.failed} failed` : '') +
      ` | source: ${summary.source}`
    );

    if (NODE_ENV === 'development') {
      const rainy = summary.results
        .filter((r) => r.ok && r.reading?.rainfallMm > 0)
        .map((r) => `${r.city} (${r.reading.rainfallMm}mm)`)
        .join(', ');
      if (rainy) console.log(`[weather-cron] 🌧  Rain detected: ${rainy}`);
    }
  } catch (err) {
    console.error(`[weather-cron] Unhandled error in poll cycle: ${err.message}`, err);
  } finally {
    _isRunning = false;
  }
};

/**
 * Starts the cron job.
 * Called once from server.js after the DB is connected.
 *
 * Runs an immediate cycle on startup so the DB is populated right away
 * rather than waiting for the first interval tick.
 */
const startWeatherCron = () => {
  if (_cronHandle) {
    console.warn('[weather-cron] Already started — ignoring duplicate start call');
    return;
  }

  const intervalMs = WEATHER_POLL_INTERVAL_MINUTES * 60 * 1000;

  console.log(
    `[weather-cron] Starting — interval: ${WEATHER_POLL_INTERVAL_MINUTES} min` +
    ` | running immediate first poll...`
  );

  // Fire immediately, then on interval
  runPollCycle();
  _cronHandle = setInterval(runPollCycle, intervalMs);

  // Prevent the interval from blocking process exit in test environments
  if (_cronHandle.unref) _cronHandle.unref();
};

/**
 * Stops the cron job gracefully.
 * Useful in tests and for clean shutdown.
 */
const stopWeatherCron = () => {
  if (_cronHandle) {
    clearInterval(_cronHandle);
    _cronHandle = null;
    console.log('[weather-cron] Stopped');
  }
};

module.exports = { startWeatherCron, stopWeatherCron, runPollCycle };