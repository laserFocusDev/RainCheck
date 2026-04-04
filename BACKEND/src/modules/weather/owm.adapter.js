const https = require('https');
const { OPENWEATHER_API_KEY } = require('../../config/env');

const OWM_BASE = 'https://api.openweathermap.org/data/2.5/weather';

/**
 * Fetches current weather from OpenWeatherMap for a given query string.
 *
 * @param {string} cityQuery  e.g. "Chennai,IN"
 * @returns {Promise<OWMCurrentWeatherResponse>}
 * @throws  Error with .status and .owmCode when OWM returns non-200
 */
const fetchCurrentWeather = (cityQuery) => {
  const url =
    `${OWM_BASE}?q=${encodeURIComponent(cityQuery)}` +
    `&appid=${OPENWEATHER_API_KEY}&units=metric`;

  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let raw = '';
      res.on('data', (chunk) => (raw += chunk));
      res.on('end', () => {
        let parsed;
        try {
          parsed = JSON.parse(raw);
        } catch {
          return reject(new Error(`OWM returned non-JSON for "${cityQuery}": ${raw}`));
        }

        if (res.statusCode !== 200) {
          const err = new Error(
            `OWM error for "${cityQuery}": ${parsed.message || res.statusCode}`
          );
          err.status   = res.statusCode;
          err.owmCode  = parsed.cod;
          return reject(err);
        }

        resolve(parsed);
      });
    }).on('error', reject);
  });
};

/**
 * Normalises a raw OWM response into the shape the weather service expects.
 *
 * @param   {string} citySlug
 * @param   {string} cityQuery
 * @param   {object} owmData   raw OWM JSON
 * @returns {NormalisedReading}
 */
const normaliseOWMResponse = (citySlug, cityQuery, owmData) => ({
  city:               citySlug,
  cityQuery,
  rainfallMm:         owmData?.rain?.['1h'] ?? 0,
  weatherMain:        owmData?.weather?.[0]?.main        ?? 'Unknown',
  weatherDescription: owmData?.weather?.[0]?.description ?? 'unknown',
  tempCelsius:        owmData?.main?.temp   ?? null,
  windSpeedMs:        owmData?.wind?.speed  ?? null,
  // OWM returns a Unix timestamp in `dt` (UTC)
  observedAt:         new Date((owmData.dt ?? Math.floor(Date.now() / 1000)) * 1000),
  source:             'openweathermap',
  rawPayload:         owmData,
});

module.exports = { fetchCurrentWeather, normaliseOWMResponse };