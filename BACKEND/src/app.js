const express = require('express');
const app = express();

const { authenticate } = require('./middlewares/auth.middleware');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
const userRoutes         = require('./modules/user/user.routes');
const subscriptionRoutes = require('./modules/subscription/subscription.routes');
const weatherRoutes      = require('./modules/weather/weather.routes');
// const triggerRoutes   = require('./modules/trigger/trigger.routes');
// const payoutRoutes    = require('./modules/payout/payout.routes');

app.use('/api/v1/auth', userRoutes);

// Protected user routes
app.use('/api/v1/subscriptions', authenticate, subscriptionRoutes);

// Optional: expose read-only weather
app.use('/api/v1/weather', weatherRoutes);

// ❌ DO NOT expose trigger/payout publicly

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'RainCheck API' }));

// 404 handler
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});

module.exports = app;