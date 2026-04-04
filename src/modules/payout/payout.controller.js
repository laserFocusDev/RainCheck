const payoutService = require('./payout.service');

/**
 * GET /api/v1/payouts/me
 * Returns the authenticated user's payout history.
 */
const getMyPayouts = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page  || '1',  10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '20', 10)));
    const result = await payoutService.getUserPayoutHistory(req.user.userId, { page, limit });
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/v1/payouts/me/summary
 * Returns weekly payout summary and remaining caps for the authenticated user.
 */
const getMySummary = async (req, res, next) => {
  try {
    const summary = await payoutService.getUserWeeklySummary(req.user.userId);
    res.status(200).json({ success: true, summary });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/payouts/process  (internal / admin)
 * Manually triggers a payout processing cycle — dev / ops convenience.
 */
const triggerProcessing = async (req, res, next) => {
  try {
    const { runPayoutCycle } = require('./payout.cron');
    runPayoutCycle(); // fire-and-forget
    res.status(202).json({
      success: true,
      message: 'Payout processing cycle triggered. Check server logs for results.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/payouts/recover  (internal / admin)
 * Manually triggers stuck-payout recovery.
 */
const triggerRecovery = async (req, res, next) => {
  try {
    const result = await payoutService.recoverStuckPayouts();
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

module.exports = { getMyPayouts, getMySummary, triggerProcessing, triggerRecovery };
