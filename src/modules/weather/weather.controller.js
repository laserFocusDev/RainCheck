const weatherService = require('./weather.service');
const { getCityBySlug, getAllSlugs } = require('../../config/cities');

/**
 * GET /api/v1/weather
 * Returns latest reading for every registered city.
 */
const getAllLatest = async (req, res, next) => {
  try {
    const readings = await weatherService.getLatestReadingsAllCities();
    res.status(200).json({ success: true, count: readings.length, readings });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/v1/weather/:city
 * Returns latest reading for a specific city slug.
 */
const getCityLatest = async (req, res, next) => {
  try {
    const { city } = req.params;
    getCityBySlug(city); // validates slug — throws 500-ish if unknown; caught below

    const reading = await weatherService.getLatestReading(city);
    if (!reading) {
      return res.status(404).json({
        success: false,
        message: `No readings found for "${city}" yet. The cron may not have run.`,
      });
    }
    res.status(200).json({ success: true, reading });
  } catch (err) {
    if (err.message?.startsWith('City "')) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * GET /api/v1/weather/:city/history?hours=24
 * Returns recent readings for a city (for charts / dashboards).
 */
const getCityHistory = async (req, res, next) => {
  try {
    const { city } = req.params;
    getCityBySlug(city);

    const hours = Math.min(
      168, // max 7 days
      Math.max(1, parseInt(req.query.hours || '24', 10))
    );

    const readings = await weatherService.getReadingHistory(city, hours);
    res.status(200).json({ success: true, city, hours, count: readings.length, readings });
  } catch (err) {
    if (err.message?.startsWith('City "')) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next(err);
  }
};

/**
 * POST /api/v1/weather/poll  (internal / admin)
 * Manually triggers a poll cycle — useful in development.
 */
const triggerManualPoll = async (req, res, next) => {
  try {
    const { runPollCycle } = require('./weather.cron');
    // Fire-and-forget; respond immediately
    runPollCycle();
    res.status(202).json({
      success: true,
      message: 'Poll cycle triggered. Check server logs for results.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAllLatest, getCityLatest, getCityHistory, triggerManualPoll };