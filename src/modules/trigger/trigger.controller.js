const triggerService = require('./trigger.service');

/**
 * GET /api/v1/triggers/me
 * Returns the authenticated user's trigger event history.
 */
const getMyHistory = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page  || '1',  10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit || '20', 10)));
    const result = await triggerService.getUserTriggerHistory(req.user.userId, { page, limit });
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/triggers/evaluate  (internal / admin)
 * Manually fires a full evaluation cycle — dev convenience endpoint.
 */
const manualEvaluate = async (req, res, next) => {
  try {
    const { runEvaluationCycle } = require('./trigger.cron');
    runEvaluationCycle(); // fire-and-forget
    res.status(202).json({
      success: true,
      message: 'Trigger evaluation cycle started. Check server logs for results.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/v1/triggers/evaluate/:city  (internal / admin)
 * Evaluates a single city immediately — useful for testing specific cities.
 */
const evaluateCity = async (req, res, next) => {
  try {
    const summary = await triggerService.evaluateCity(req.params.city);
    res.status(200).json({ success: true, summary });
  } catch (err) {
    next(err);
  }
};

module.exports = { getMyHistory, manualEvaluate, evaluateCity };