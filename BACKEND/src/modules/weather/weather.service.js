const RainfallReading = require('./rainfallReading.model');
const { fetchCurrentWeather, normaliseOWMResponse } = require('./owm.adapter');
const { getMockReading } = require('./weather.mock');
const { CITIES }         = require('../../config/cities');
const { WEATHER_USE_MOCK } = require('../../config/env');

// ─── Core fetch ───────────────────────────────────────────────────────────────

/**
 * Fetches weather for a single city, persists the reading, and returns it.
 *
 * Errors from the upstream API are caught per-city so one failing city
 * doesn't abort the whole poll cycle.
 *
 * @param   {{ slug, owmQuery, displayName }} cityConfig
 * @returns {{ ok: boolean, city: string, reading?: object, error?: string }}
 */
const fetchAndStoreCity = async ({ slug, owmQuery, displayName }) => {
  try {
    let normalised;

    if (WEATHER_USE_MOCK) {
      normalised = getMockReading(slug, owmQuery);
    } else {
      const raw  = await fetchCurrentWeather(owmQuery);
      normalised = normaliseOWMResponse(slug, owmQuery, raw);
    }

    const reading = await RainfallReading.create({
      city:               normalised.city,
      cityQuery:          normalised.cityQuery,
      rainfallMm:         normalised.rainfallMm,
      weatherMain:        normalised.weatherMain,
      weatherDescription: normalised.weatherDescription,
      tempCelsius:        normalised.tempCelsius,
      windSpeedMs:        normalised.windSpeedMs,
      observedAt:         normalised.observedAt,
      fetchedAt:          new Date(),
      source:             normalised.source,
      rawPayload:         normalised.rawPayload,
    });

    return { ok: true, city: slug, reading: toPublicReading(reading) };
  } catch (err) {
    console.error(`[weather] Failed to fetch "${displayName}": ${err.message}`);
    return { ok: false, city: slug, error: err.message };
  }
};

// ─── Poll all cities (called by cron) ─────────────────────────────────────────

/**
 * Fetches weather for every registered city in parallel.
 * Returns a summary object the cron job logs.
 *
 * @returns {{ total, succeeded, failed, results }}
 */
const pollAllCities = async () => {
  const results = await Promise.all(CITIES.map(fetchAndStoreCity));

  const succeeded = results.filter((r) => r.ok).length;
  const failed    = results.filter((r) => !r.ok).length;

  return {
    total: CITIES.length,
    succeeded,
    failed,
    source: WEATHER_USE_MOCK ? 'mock' : 'openweathermap',
    results,
  };
};

// ─── Query helpers (used by routes + future trigger module) ───────────────────

/**
 * Returns the most recent reading for a single city.
 *
 * @param   {string} citySlug
 * @returns {object|null}
 */
const getLatestReading = async (citySlug) => {
  const reading = await RainfallReading
    .findOne({ city: citySlug.toLowerCase() })
    .sort({ fetchedAt: -1 })
    .lean();

  return reading ? toPublicReading(reading) : null;
};

/**
 * Returns the latest reading for every registered city in one query.
 * Uses an aggregation pipeline so we get one doc per city efficiently.
 *
 * @returns {object[]}
 */
const getLatestReadingsAllCities = async () => {
  const readings = await RainfallReading.aggregate([
    { $sort: { city: 1, fetchedAt: -1 } },
    {
      $group: {
        _id:                '$city',
        rainfallMm:         { $first: '$rainfallMm' },
        weatherMain:        { $first: '$weatherMain' },
        weatherDescription: { $first: '$weatherDescription' },
        tempCelsius:        { $first: '$tempCelsius' },
        fetchedAt:          { $first: '$fetchedAt' },
        observedAt:         { $first: '$observedAt' },
        source:             { $first: '$source' },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return readings.map((r) => ({
    city:               r._id,
    rainfallMm:         r.rainfallMm,
    weatherMain:        r.weatherMain,
    weatherDescription: r.weatherDescription,
    tempCelsius:        r.tempCelsius,
    fetchedAt:          r.fetchedAt,
    observedAt:         r.observedAt,
    source:             r.source,
    isRaining:          r.rainfallMm > 0,
  }));
};

/**
 * Returns recent readings for a city (for history / sparkline charts).
 *
 * @param   {string} citySlug
 * @param   {number} limitHours  How many hours of history to return
 * @returns {object[]}
 */
const getReadingHistory = async (citySlug, limitHours = 24) => {
  const since = new Date(Date.now() - limitHours * 60 * 60 * 1000);
  const readings = await RainfallReading
    .find({ city: citySlug.toLowerCase(), fetchedAt: { $gte: since } })
    .sort({ fetchedAt: -1 })
    .lean();

  return readings.map(toPublicReading);
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Strips rawPayload from API responses — clients don't need it */
const toPublicReading = (doc) => ({
  id:                 doc._id,
  city:               doc.city,
  rainfallMm:         doc.rainfallMm,
  weatherMain:        doc.weatherMain,
  weatherDescription: doc.weatherDescription,
  tempCelsius:        doc.tempCelsius,
  windSpeedMs:        doc.windSpeedMs,
  observedAt:         doc.observedAt,
  fetchedAt:          doc.fetchedAt,
  source:             doc.source,
  isRaining:          doc.rainfallMm > 0,
});

module.exports = {
  pollAllCities,
  fetchAndStoreCity,
  getLatestReading,
  getLatestReadingsAllCities,
  getReadingHistory,
};