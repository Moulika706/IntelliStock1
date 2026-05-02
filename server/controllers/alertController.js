// server/controllers/alertController.js
const Batch = require('../models/Batch');
const { generateSuggestion, getSeverityLevel } = require('../services/suggestionEngine');
const { getVelocityData, computeDaysUntilExpiry } = require('../services/expiryService');

exports.getAll = async (req, res) => {
  const { severity, category, page = 1, limit = 50 } = req.query;
  const filter = {
    status: { $in: ['near_expiry', 'critical', 'expired'] },
    quantity_remaining: { $gt: 0 }
  };
  if (category) filter.category = category;

  let batches = await Batch.find(filter).sort({ days_until_expiry: 1 });

  // Enrich with suggestions
  const alerts = await Promise.all(batches.map(async (batch) => {
    const velocityData = await getVelocityData(batch.product_id, batch._id);
    const daysLeft = computeDaysUntilExpiry(batch.expiry_date);
    const suggestion = generateSuggestion({ ...batch.toObject(), days_until_expiry: daysLeft }, velocityData);
    return {
      batch: batch.toObject(),
      suggestion,
      velocity: velocityData,
      days_until_expiry: daysLeft
    };
  }));

  // Filter by severity if requested
  const filtered = severity ? alerts.filter(a => a.suggestion.severity === severity) : alerts;

  // Also include 'active' batches with <=30 days (yellow alerts)
  const yellowBatches = await Batch.find({
    status: 'active',
    days_until_expiry: { $gt: 0, $lte: 30 },
    quantity_remaining: { $gt: 0 }
  }).sort({ days_until_expiry: 1 });

  const yellowAlerts = await Promise.all(yellowBatches.map(async (batch) => {
    const velocityData = await getVelocityData(batch.product_id, batch._id);
    const daysLeft = computeDaysUntilExpiry(batch.expiry_date);
    const suggestion = generateSuggestion({ ...batch.toObject(), days_until_expiry: daysLeft }, velocityData);
    return { batch: batch.toObject(), suggestion, velocity: velocityData, days_until_expiry: daysLeft };
  }));

  const all = severity === 'yellow' ? yellowAlerts : [...filtered, ...yellowAlerts.filter(a => !severity)];
  // Sort by severity order
  const severityOrder = { critical: 0, red: 1, orange: 2, yellow: 3, green: 4 };
  all.sort((a, b) => (severityOrder[a.suggestion.severity] ?? 4) - (severityOrder[b.suggestion.severity] ?? 4));

  res.json({ success: true, alerts: all, total: all.length });
};

exports.getSummary = async (req, res) => {
  const batches = await Batch.find({
    status: { $nin: ['sold_out'] },
    quantity_remaining: { $gt: 0 }
  });

  const summary = { critical: 0, red: 0, orange: 0, yellow: 0, green: 0, total_at_risk: 0 };
  for (const b of batches) {
    const daysLeft = computeDaysUntilExpiry(b.expiry_date);
    const sev = getSeverityLevel(daysLeft);
    summary[sev] = (summary[sev] || 0) + 1;
    if (sev !== 'green') summary.total_at_risk++;
  }
  res.json({ success: true, summary });
};

exports.getByBatch = async (req, res) => {
  const batch = await Batch.findById(req.params.batch_id);
  if (!batch) return res.status(404).json({ success: false, message: 'Batch not found' });

  const daysLeft = computeDaysUntilExpiry(batch.expiry_date);
  const velocityData = await getVelocityData(batch.product_id, batch._id);
  const suggestion = generateSuggestion({ ...batch.toObject(), days_until_expiry: daysLeft }, velocityData);

  res.json({ success: true, batch, suggestion, velocity: velocityData, days_until_expiry: daysLeft });
};

exports.logAction = async (req, res) => {
  const { action_taken } = req.body;
  const batch = await Batch.findByIdAndUpdate(req.params.batch_id, {
    alert_acknowledged: true,
    alert_action_taken: action_taken,
    alert_actioned_at: new Date()
  }, { new: true });
  if (!batch) return res.status(404).json({ success: false, message: 'Batch not found' });
  res.json({ success: true, batch });
};
