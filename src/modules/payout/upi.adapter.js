const {
  MOCK_TRANSFER_DELAY_MS_MIN,
  MOCK_TRANSFER_DELAY_MS_MAX,
  MOCK_FAILURE_RATE,
} = require('../../config/payoutRules');

/**
 * Mock UPI Payment Adapter
 *
 * Simulates the interface of a real UPI payment provider (e.g. Razorpay,
 * Cashfree, PayU). When a real provider is integrated, only this file
 * changes — the payout service calls the same interface unchanged.
 *
 * Real integration would:
 *  1. POST to provider's payout API with referenceId, upiId, amount
 *  2. Receive a provider transaction ID
 *  3. Handle webhooks for async status updates
 *  4. Implement idempotency using referenceId
 */

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const randomBetween = (min, max) => Math.random() * (max - min) + min;

/**
 * Initiates a UPI transfer to the given UPI ID.
 *
 * @param {{ referenceId, upiId, amountINR, userId }} params
 * @returns {Promise<TransferResult>}
 *
 * TransferResult shape:
 *   { success: true,  transactionId, providerRef, processedAt }
 *   { success: false, errorCode, errorMessage }
 */
const initiateTransfer = async ({ referenceId, upiId, amountINR, userId }) => {
  // Simulate real network latency
  const latencyMs = randomBetween(MOCK_TRANSFER_DELAY_MS_MIN, MOCK_TRANSFER_DELAY_MS_MAX);
  await delay(latencyMs);

  // Simulate transient failures at configured rate
  if (Math.random() < MOCK_FAILURE_RATE) {
    const errors = [
      { errorCode: 'UPI_INVALID_VPA',      errorMessage: 'VPA not registered with any bank' },
      { errorCode: 'BANK_TIMEOUT',          errorMessage: 'Bank server did not respond in time' },
      { errorCode: 'INSUFFICIENT_BALANCE',  errorMessage: 'Payout account balance insufficient' },
    ];
    const error = errors[Math.floor(Math.random() * errors.length)];
    return {
      success: false,
      referenceId,
      ...error,
      _mock: true,
      latencyMs: Math.round(latencyMs),
    };
  }

  // Successful transfer
  const transactionId = `UPI${Date.now()}${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

  return {
    success:       true,
    referenceId,
    transactionId,
    providerRef:   `MOCK-${transactionId}`,
    upiId,
    amountINR,
    processedAt:   new Date().toISOString(),
    _mock:         true,
    latencyMs:     Math.round(latencyMs),
  };
};

/**
 * Queries the status of a previously initiated transfer.
 * Used for stuck-payout recovery.
 *
 * @param {string} referenceId
 * @returns {Promise<{ status: 'completed'|'failed'|'pending', transactionId? }>}
 */
const queryTransferStatus = async (referenceId) => {
  await delay(randomBetween(100, 300));

  // Mock: anything not explicitly failed is treated as completed
  return {
    status:        'completed',
    transactionId: `UPI${referenceId.slice(-8).toUpperCase()}`,
    _mock:         true,
  };
};

module.exports = { initiateTransfer, queryTransferStatus };
