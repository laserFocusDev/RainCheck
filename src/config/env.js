require('dotenv').config();

const requiredEnvVars = ['MONGO_URI', 'JWT_SECRET'];

requiredEnvVars.forEach((key) => {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
});

// Enforce weather API in production
if (process.env.NODE_ENV === 'production' && !process.env.OPENWEATHER_API_KEY) {
  throw new Error('OPENWEATHER_API_KEY is required in production');
}

module.exports = {
  PORT: process.env.PORT || 3000,
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  OTP_EXPIRY_MINUTES: parseInt(process.env.OTP_EXPIRY_MINUTES || '5', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',

  // Weather
  OPENWEATHER_API_KEY: process.env.OPENWEATHER_API_KEY || '',
  WEATHER_POLL_INTERVAL_MINUTES: parseInt(process.env.WEATHER_POLL_INTERVAL_MINUTES || '15', 10),
  WEATHER_USE_MOCK:
    process.env.NODE_ENV !== 'production' && !process.env.OPENWEATHER_API_KEY,
};

// Debug logs only in dev
if (process.env.NODE_ENV !== 'production') {
  console.log("Loaded MONGO_URI:", process.env.MONGO_URI);
}