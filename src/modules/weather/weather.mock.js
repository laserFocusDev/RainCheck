/**
 * Mock weather provider for development and testing.
 * Supports FORCE_RAIN mode for deterministic testing.
 */

const { IST_OFFSET_HOURS, COVERAGE_WINDOW } = require('../../config/subscriptionRules');

const FORCE_RAIN = process.env.FORCE_RAIN === 'true';

// ─────────────────────────────────────────────────────────────
// Weather condition weights
// ─────────────────────────────────────────────────────────────

const DRY_CONDITIONS = [
  ['Clear',  'clear sky',        50],
  ['Clouds', 'few clouds',       25],
  ['Clouds', 'scattered clouds', 15],
  ['Clouds', 'overcast clouds',  10],
];

const RAIN_CONDITIONS = [
  ['Drizzle', 'light intensity drizzle', 20],
  ['Rain',    'light rain',              35],
  ['Rain',    'moderate rain',           30],
  ['Rain',    'heavy intensity rain',    15],
];

const RAINFALL_RANGES = {
  'light intensity drizzle': [0.1, 1.0],
  'light rain':              [1.0, 4.0],
  'moderate rain':           [4.0, 10.0],
  'heavy intensity rain':    [10.0, 25.0],
};

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

const pickWeighted = (items) => {
  const total = items.reduce((s, [, , w]) => s + w, 0);
  let r = Math.random() * total;

  for (const item of items) {
    r -= item[2];
    if (r <= 0) return item;
  }
  return items[items.length - 1];
};

const randBetween = (min, max) =>
  parseFloat((Math.random() * (max - min) + min).toFixed(2));

// ─────────────────────────────────────────────────────────────
// MAIN MOCK FUNCTION
// ─────────────────────────────────────────────────────────────

const getMockReading = (citySlug, cityQuery) => {
  const nowUTC = new Date();

  // IST conversion
  const istHour = new Date(
    nowUTC.getTime() + IST_OFFSET_HOURS * 60 * 60 * 1000
  ).getHours();

  const inWindow =
    istHour >= COVERAGE_WINDOW.START_HOUR &&
    istHour < COVERAGE_WINDOW.END_HOUR;

  let weatherMain, weatherDescription, rainfallMm;

  // ─────────────────────────────────────────────
  // 🔥 FORCE MODE (for testing full pipeline)
  // ─────────────────────────────────────────────
  if (FORCE_RAIN) {
    weatherMain = 'Rain';
    weatherDescription = 'heavy intensity rain';
    rainfallMm = 20; // guaranteed trigger
  } else {
    const rainChance = inWindow ? 0.4 : 0.1;
    const isRaining = Math.random() < rainChance;

    if (isRaining) {
      const [main, desc] = pickWeighted(RAIN_CONDITIONS);
      weatherMain = main;
      weatherDescription = desc;

      const [lo, hi] = RAINFALL_RANGES[desc] || [1, 5];
      rainfallMm = randBetween(lo, hi);
    } else {
      const [main, desc] = pickWeighted(DRY_CONDITIONS);
      weatherMain = main;
      weatherDescription = desc;
      rainfallMm = 0;
    }
  }

  // ─────────────────────────────────────────────
  // Temperature simulation (city-based realism)
  // ─────────────────────────────────────────────

  const TEMP_DEFAULTS = {
    chennai:   { min: 28, max: 36 },
    mumbai:    { min: 26, max: 34 },
    bengaluru: { min: 20, max: 28 },
    hyderabad: { min: 24, max: 32 },
    delhi:     { min: 22, max: 38 },
    kolkata:   { min: 26, max: 35 },
    pune:      { min: 22, max: 30 },
  };

  const { min: tMin, max: tMax } =
    TEMP_DEFAULTS[citySlug] || { min: 24, max: 34 };

  const tempCelsius = parseFloat(randBetween(tMin, tMax).toFixed(1));
  const windSpeedMs = parseFloat(randBetween(0.5, 8.0).toFixed(1));

  // ─────────────────────────────────────────────
  // Raw payload (mimics OpenWeatherMap)
  // ─────────────────────────────────────────────

  const rawPayload = {
    _mock: true,
    dt: Math.floor(nowUTC.getTime() / 1000),
    name: cityQuery,
    weather: [{ main: weatherMain, description: weatherDescription }],
    main: { temp: tempCelsius },
    wind: { speed: windSpeedMs },
    rain: rainfallMm > 0 ? { '1h': rainfallMm } : {},
  };

  return {
    city: citySlug,
    cityQuery,
    rainfallMm,
    weatherMain,
    weatherDescription,
    tempCelsius,
    windSpeedMs,
    observedAt: nowUTC,
    source: 'mock',
    rawPayload,
  };
};

module.exports = { getMockReading };