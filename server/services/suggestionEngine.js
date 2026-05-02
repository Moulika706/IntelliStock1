// server/services/suggestionEngine.js
// Generates actionable alert suggestion text — runs server-side only, never in React

function generateSuggestion(batch, velocityData = {}) {
  const daysLeft = batch.days_until_expiry;
  const unitsLeft = batch.quantity_remaining;
  const dailyVelocity = velocityData.avg_daily_velocity_7d || 0;
  const projectedSelloutDays = dailyVelocity > 0 ? unitsLeft / dailyVelocity : Infinity;
  const projectedUnsold = Math.max(0, unitsLeft - dailyVelocity * daysLeft);
  const potentialLoss = projectedUnsold * (batch.selling_price || 0);
  const selloutBeforeExpiry = projectedSelloutDays < daysLeft;

  if (daysLeft <= 0) {
    return {
      severity: 'critical',
      color: '#ef4444',
      message: `Batch ${batch.batch_id} of ${batch.product_name} has expired or expires today. Remove from shelf immediately and log disposal to maintain audit trail.`,
      actions: ['remove_from_shelf', 'log_disposal'],
      potential_loss: potentialLoss,
      projected_unsold: Math.ceil(projectedUnsold)
    };
  }
  if (daysLeft <= 6) {
    return {
      severity: 'red',
      color: '#dc2626',
      message: `${unitsLeft} units of ${batch.product_name} expire in ${daysLeft} day(s). Potential loss: ₹${potentialLoss.toFixed(0)}. Options: (1) Flash sale — 40–50% discount, (2) Staff consumption, (3) Charity donation.`,
      actions: ['apply_discount', 'staff_consumption', 'donate'],
      potential_loss: potentialLoss,
      projected_unsold: Math.ceil(projectedUnsold)
    };
  }
  if (daysLeft <= 14) {
    return {
      severity: 'orange',
      color: '#ea580c',
      message: `${unitsLeft} units of ${batch.product_name} expire in ${daysLeft} days. Estimated unsold: ${Math.ceil(projectedUnsold)} units. Suggested markdown: 20–30%. Consider bundling with complementary products.`,
      actions: ['apply_discount', 'bundle_promotion'],
      potential_loss: potentialLoss,
      projected_unsold: Math.ceil(projectedUnsold)
    };
  }
  if (daysLeft <= 30) {
    return {
      severity: 'yellow',
      color: '#d97706',
      message: `${batch.product_name} is selling at ${dailyVelocity.toFixed(1)} units/day. At this rate it will sell out in ~${Math.ceil(projectedSelloutDays)} days, which is ${selloutBeforeExpiry ? '✅ before' : '⚠️ after'} the expiry date. Consider a 10–15% promotional price to accelerate sales.`,
      actions: ['monitor', 'light_promotion'],
      potential_loss: potentialLoss,
      projected_unsold: Math.ceil(projectedUnsold)
    };
  }
  return {
    severity: 'green',
    color: '#16a34a',
    message: 'No action needed.',
    actions: [],
    potential_loss: 0,
    projected_unsold: 0
  };
}

function getSeverityLevel(daysLeft) {
  if (daysLeft <= 0) return 'critical';
  if (daysLeft <= 6) return 'red';
  if (daysLeft <= 14) return 'orange';
  if (daysLeft <= 30) return 'yellow';
  return 'green';
}

module.exports = { generateSuggestion, getSeverityLevel };
