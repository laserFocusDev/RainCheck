const subscriptionService = require('./subscription.service');

/**
 * POST /api/v1/subscriptions
 * Auth: required
 *
 * Creates a new weekly subscription for the authenticated user.
 */
const subscribe = async (req, res, next) => {
  try {
    const result = await subscriptionService.subscribe(req.user.userId);
    res.status(201).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/v1/subscriptions/me
 * Auth: required
 *
 * Returns the current (or most recent) subscription with live coverage state.
 */
const getCurrentSubscription = async (req, res, next) => {
  try {
    const result = await subscriptionService.getCurrentSubscription(req.user.userId);
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/v1/subscriptions/history
 * Auth: required
 * Query: ?page=1&limit=10
 */
const getSubscriptionHistory = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page  || '1',  10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '10', 10)));
    const result = await subscriptionService.getSubscriptionHistory(req.user.userId, { page, limit });
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

module.exports = { subscribe, getCurrentSubscription, getSubscriptionHistory };