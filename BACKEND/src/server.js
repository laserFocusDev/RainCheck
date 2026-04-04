const app = require('./app');
const connectDB = require('./config/db');
const { PORT } = require('./config/env');
const { startWeatherCron } = require('./modules/weather/weather.cron');
const { startTriggerCron } = require('./modules/trigger/trigger.cron');
const { startPayoutCron }  = require('./modules/payout/payout.cron');

const start = async () => {
  try {
    await connectDB();
    console.log("✅ DB connected");

    startWeatherCron();
    console.log("🌦️ Weather cron started");

    startTriggerCron();
    console.log("⚡ Trigger cron started");

    startPayoutCron();
    console.log("💸 Payout cron started");

    app.listen(PORT, () => {
      console.log(`🌧️ RainCheck API running on port ${PORT}`);
    });

  } catch (err) {
    console.error("❌ Server startup failed:", err);
    process.exit(1);
  }
};

start();