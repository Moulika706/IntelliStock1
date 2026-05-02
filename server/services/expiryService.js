// server/services/expiryService.js
const Batch = require('../models/Batch');
const BillingData = require('../models/BillingData');
const { generateSuggestion, getSeverityLevel } = require('./suggestionEngine');

/**
 * Compute days_until_expiry for a batch from today
 */
function computeDaysUntilExpiry(expiryDate) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);
  return Math.floor((expiry - today) / (1000 * 60 * 60 * 24));
}

/**
 * Map days_until_expiry to batch status string
 */
function computeBatchStatus(daysLeft, quantityRemaining) {
  if (quantityRemaining <= 0) return 'sold_out';
  if (daysLeft <= 0) return 'expired';
  if (daysLeft <= 6) return 'critical';
  if (daysLeft <= 14) return 'near_expiry';
  return 'active';
}

/**
 * Get 7-day velocity for a batch/product
 */
async function getVelocityData(product_id, batch_id) {
  const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [v7, v30] = await Promise.all([
    BillingData.aggregate([
      { $match: { product_id, sold_at: { $gte: since7d } } },
      { $group: { _id: null, total: { $sum: '$quantity_sold' } } }
    ]),
    BillingData.aggregate([
      { $match: { product_id, sold_at: { $gte: since30d } } },
      { $group: { _id: null, total: { $sum: '$quantity_sold' } } }
    ])
  ]);

  return {
    avg_daily_velocity_7d: (v7[0]?.total || 0) / 7,
    avg_daily_velocity_30d: (v30[0]?.total || 0) / 30
  };
}

/**
 * Main daily sweep — updates all active batches
 * Called by cron at midnight and can be triggered manually
 */
async function runExpirySweep() {
  console.log('[ExpiryService] Starting daily expiry sweep...');
  const batches = await Batch.find({
    status: { $nin: ['sold_out', 'expired'] },
    quantity_remaining: { $gt: 0 }
  });

  let updated = 0;
  let alerts = { critical: 0, red: 0, orange: 0, yellow: 0, green: 0 };

  for (const batch of batches) {
    const daysLeft = computeDaysUntilExpiry(batch.expiry_date);
    const newStatus = computeBatchStatus(daysLeft, batch.quantity_remaining);
    const severity = getSeverityLevel(daysLeft);

    const velocityData = await getVelocityData(batch.product_id, batch._id);
    const suggestion = generateSuggestion(
      { ...batch.toObject(), days_until_expiry: daysLeft },
      velocityData
    );

    await Batch.findByIdAndUpdate(batch._id, {
      days_until_expiry: daysLeft,
      status: newStatus,
      expiry_risk_score: computeRiskScore(daysLeft, batch.quantity_remaining, velocityData.avg_daily_velocity_7d)
    });

    alerts[severity] = (alerts[severity] || 0) + 1;
    updated++;
  }

  console.log(`[ExpiryService] Sweep complete. Updated ${updated} batches.`, alerts);
  return { updated, alerts };
}

/**
 * Compute a simple 0–1 expiry risk score
 * 1.0 = batch will definitely expire before selling out
 */
function computeRiskScore(daysLeft, quantityRemaining, dailyVelocity) {
  if (daysLeft <= 0) return 1.0;
  if (dailyVelocity <= 0) return daysLeft <= 14 ? 0.9 : 0.5;
  const selloutDays = quantityRemaining / dailyVelocity;
  if (selloutDays <= daysLeft) return Math.max(0, 0.3 - (daysLeft - selloutDays) / daysLeft);
  // Will expire before selling out
  const ratio = selloutDays / Math.max(daysLeft, 1);
  return Math.min(1.0, (ratio - 1) / 5 + 0.5);
}

module.exports = { runExpirySweep, computeDaysUntilExpiry, computeBatchStatus, getVelocityData, computeRiskScore };
