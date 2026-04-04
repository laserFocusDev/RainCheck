const mongoose = require('mongoose');

/**
 * Stores a single rainfall observation for a city at a point in time.
 *
 * Design choices:
 *  - One document per (city × fetchedAt) snapshot — append-only.
 *    The trigger module queries the most recent reading for a city; it
 *    never mutates weather history.
 *  - `source` records where the data came from so mock vs live readings
 *    are always distinguishable in the DB.
 *  - `rainfallMm` is the 1-hour precipitation accumulation from OWM's
 *    `rain.1h` field (mm). This is the canonical payout threshold value.
 *  - Raw API payload is stored in `rawPayload` for audit / replay.
 */
const rainfallReadingSchema = new mongoose.Schema(
  {
    city: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },

    // Normalised city name as used in OpenWeatherMap queries (e.g. "Chennai,IN")
    cityQuery: {
      type: String,
      required: true,
      trim: true,
    },

    // mm of rain in the last 1 hour — 0 when dry, null when sensor unavailable
    rainfallMm: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },

    // General weather condition string, e.g. "Rain", "Drizzle", "Clear"
    weatherMain: {
      type: String,
      trim: true,
    },

    // Short description, e.g. "moderate rain"
    weatherDescription: {
      type: String,
      trim: true,
    },

    // Temperature in Celsius at time of reading (informational)
    tempCelsius: {
      type: Number,
    },

    // Wind speed m/s (useful for future trigger tuning)
    windSpeedMs: {
      type: Number,
    },

    // UTC timestamp of the observation according to the data source
    observedAt: {
      type: Date,
      required: true,
    },

    // UTC timestamp when our cron fetched this data
    fetchedAt: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },

    // 'openweathermap' | 'mock'
    source: {
      type: String,
      enum: ['openweathermap', 'mock'],
      required: true,
    },

    // Full raw API response — stored for audit trail / trigger replay
    rawPayload: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: false, // fetchedAt is our explicit timestamp
    collection: 'rainfall_readings',
  }
);

// Primary query pattern: latest reading for a city
rainfallReadingSchema.index({ city: 1, fetchedAt: -1 });

// Trigger module pattern: all rainy cities in the last N minutes
rainfallReadingSchema.index({ fetchedAt: -1, rainfallMm: 1 });

// TTL — auto-purge readings older than 30 days (no payout decision needs older data)
rainfallReadingSchema.index({ fetchedAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

module.exports = mongoose.model('RainfallReading', rainfallReadingSchema);