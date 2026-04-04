/**
 * Mock weather provider for development and CI.
 *
 * Produces deterministic-ish readings so you can reason about test output:
 *  - During the coverage window (18–23 IST) there is a 40% chance of rain.
 *  - Outside the window there is a 10% chance of rain.
 *  - Rainfall amounts mirror real monsoon patterns for Indian cities.
 *
 * The mock is intentionally stateless — each call is independent.
 */

const { IST_OFFSET_HOURS, COVERAGE_WINDOW } = require('../../config/subscriptionRules');

// Weighted weather conditions: [weatherMain, description, probability weight]
const DRY_CONDITIONS = [
  ['Clear',   'clear sky',          50],
  ['Clouds',  'few clouds',         25],
  ['Clouds',  'scattered clouds',   15],
  ['Clouds',  'overcast clouds',    10],
];

const RAIN_CONDITIONS = [
  ['Drizzle', 'light intensity drizzle', 20],
  ['Rain',    'light rain',              35],
  ['Rain',    'moderate rain',           30],
  ['Rain',    'heavy intensity rain',    15],
];

// Rainfall mm ranges per condition description
const RAINFALL_RANGES = {
  'light intensity drizzle': [0.1, 1.0],
  'light rain':              [1.0, 4.0],
  'moderate rain':           [4.0, 10.0],
  'heavy intensity rain':    [10.0, 25.0],
};

const pickWeighted = (items) => {
  const total = items.reduce((s, [, , w]) => s + w, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item[2];
    if (r <= 0) return item;
  }
  return items[items.length - 1];
};

const randBetween = (min, max) => Math.random() * (max - min) + min;

/**
 * Returns a normalised reading object for `citySlug` using mock data.
 * Shape is identical to `normaliseOWMResponse` output.
 */
const getMockReading = (citySlug, cityQuery) => {
  const nowUTC   = new Date();
  const istHour  = new Date(nowUTC.getTime() + IST_OFFSET_HOURS * 60 * 60 * 1000).getHours();
  const inWindow = istHour >= COVERAGE_WINDOW.START_HOUR && istHour < COVERAGE_WINDOW.END_HOUR;

  const rainChance = inWindow ? 0.40 : 0.10;
  const isRaining  = Math.random() < rainChance;

  let weatherMain, weatherDescription, rainfallMm;

  if (isRaining) {
    const [main, desc] = pickWeighted(RAIN_CONDITIONS);
    weatherMain        = main;
    weatherDescription = desc;
    const [lo, hi]     = RAINFALL_RANGES[desc] ?? [1, 5];
    rainfallMm         = parseFloat(randBetween(lo, hi).toFixed(2));
  } else {
    const [main, desc] = pickWeighted(DRY_CONDITIONS);
    weatherMain        = main;
    weatherDescription = desc;
    rainfallMm         = 0;
  }

  // City-specific temperature approximations (°C, summer defaults)
  const TEMP_DEFAULTS = {
    chennai:    { min: 28, max: 36 },
    mumbai:     { min: 26, max: 34 },
    bengaluru:  { min: 20, max: 28 },
    hyderabad:  { min: 24, max: 32 },
    delhi:      { min: 22, max: 38 },
    kolkata:    { min: 26, max: 35 },
    pune:       { min: 22, max: 30 },
  };
  const { min: tMin, max: tMax } = TEMP_DEFAULTS[citySlug] ?? { min: 24, max: 34 };
  const tempCelsius  = parseFloat(randBetween(tMin, tMax).toFixed(1));
  const windSpeedMs  = parseFloat(randBetween(0.5, 8.0).toFixed(1));

  const rawPayload = {
    _mock: true,
    dt:    Math.floor(nowUTC.getTime() / 1000),
    name:  cityQuery,
    weather: [{ main: weatherMain, description: weatherDescription }],
    main:    { temp: tempCelsius },
    wind:    { speed: windSpeedMs },
    rain:    isRaining ? { '1h': rainfallMm } : {},
  };

  return {
    city:               citySlug,
    cityQuery,
    rainfallMm,
    weatherMain,
    weatherDescription,
    tempCelsius,
    windSpeedMs,
    observedAt:         nowUTC,
    source:             'mock',
    rawPayload,
  };
};

module.exports = { getMockReading };