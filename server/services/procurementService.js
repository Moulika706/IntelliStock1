// server/services/procurementService.js
const Batch = require('../models/Batch');
const Product = require('../models/Product');
const BillingData = require('../models/BillingData');
const { getContextTags, getFestivalDemandMultiplier } = require('./contextTagService');
const { getWeatherDemandMultiplier } = require('./weatherService');
const WeatherSnapshot = require('../models/WeatherSnapshot');

const LEAD_TIME_DAYS = 3; // Default procurement lead time
const SAFETY_STOCK_DAYS = 3;

async function generateProcurementReport(userId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Get today's context
  const contextTags = getContextTags(today);
  const weatherSnapshot = await WeatherSnapshot.findOne({ date: today }).sort({ fetched_at: -1 });

  // Get all active products
  const products = await Product.find({ is_active: true });
  const items = [];

  for (const product of products) {
    // Get active batches
    const activeBatches = await Batch.find({
      product_id: product._id,
      status: { $nin: ['sold_out', 'expired'] }
    });
    const current_stock = activeBatches.reduce((sum, b) => sum + b.quantity_remaining, 0);

    // Compute velocity (7d and 30d)
    const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [v7, v30] = await Promise.all([
      BillingData.aggregate([
        { $match: { product_id: product._id, sold_at: { $gte: since7d } } },
        { $group: { _id: null, total: { $sum: '$quantity_sold' } } }
      ]),
      BillingData.aggregate([
        { $match: { product_id: product._id, sold_at: { $gte: since30d } } },
        { $group: { _id: null, total: { $sum: '$quantity_sold' } } }
      ])
    ]);

    const avg_daily_velocity_7d = (v7[0]?.total || 0) / 7;
    const avg_daily_velocity_30d = (v30[0]?.total || 0) / 30;
    const velocity = Math.max(avg_daily_velocity_7d, avg_daily_velocity_30d, 0.1);

    const days_until_stockout = velocity > 0 ? Math.floor(current_stock / velocity) : 999;

    // Base recommended order quantity
    let base_reorder_qty = Math.ceil(velocity * (LEAD_TIME_DAYS + SAFETY_STOCK_DAYS));

    // Apply festival multiplier
    const festivalMultiplier = getFestivalDemandMultiplier(
      contextTags.festival_tier,
      contextTags.festival_proximity_days
    );

    // Apply weather multiplier
    const weatherMultiplier = getWeatherDemandMultiplier(product.category, weatherSnapshot);

    const combined_multiplier = Math.max(festivalMultiplier, weatherMultiplier);
    const recommended_order_qty = Math.ceil(base_reorder_qty * combined_multiplier);
    const estimated_cost = recommended_order_qty * (product.default_price * 0.7); // ~70% of selling price

    // Urgency classification
    let urgency;
    if (days_until_stockout <= LEAD_TIME_DAYS) urgency = 'critical';
    else if (days_until_stockout <= LEAD_TIME_DAYS + 4) urgency = 'soon';
    else if (days_until_stockout <= 14) urgency = 'monitor';
    else urgency = 'sufficient';

    // Build reason text
    const context_factors = [];
    if (contextTags.festival_name && contextTags.festival_proximity_days <= 14) {
      context_factors.push(`${contextTags.festival_name} in ${contextTags.festival_proximity_days} days`);
    }
    if (weatherSnapshot?.is_heatwave && ['Beverages', 'Frozen', 'Personal Care'].includes(product.category)) {
      context_factors.push(`Heatwave active (${weatherSnapshot.temp_max}°C)`);
    }
    if (weatherSnapshot?.is_rainy && ['Instant Food', 'Snacks'].includes(product.category)) {
      context_factors.push(`Rainy weather boost`);
    }
    if (contextTags.is_salary_week) context_factors.push('Salary week');

    const reason_text = context_factors.length > 0
      ? `Stock needed in ${days_until_stockout} days. Boosted for: ${context_factors.join(', ')}.`
      : `Stock needed in ${days_until_stockout} days at current velocity (${velocity.toFixed(1)} units/day).`;

    if (urgency !== 'sufficient' || context_factors.length > 0) {
      items.push({
        product_id: product._id,
        product_name: product.name,
        category: product.category,
        current_stock,
        avg_daily_velocity_7d: parseFloat(avg_daily_velocity_7d.toFixed(2)),
        avg_daily_velocity_30d: parseFloat(avg_daily_velocity_30d.toFixed(2)),
        days_until_stockout,
        recommended_order_qty,
        estimated_cost: parseFloat(estimated_cost.toFixed(2)),
        urgency,
        reason_text,
        context_factors
      });
    }
  }

  // Sort: critical first
  const urgencyOrder = { critical: 0, soon: 1, monitor: 2, sufficient: 3 };
  items.sort((a, b) => urgencyOrder[a.urgency] - urgencyOrder[b.urgency]);

  return {
    generated_at: new Date(),
    generated_by: userId,
    total_skus: items.length,
    critical_count: items.filter(i => i.urgency === 'critical').length,
    soon_count: items.filter(i => i.urgency === 'soon').length,
    total_estimated_cost: parseFloat(items.reduce((s, i) => s + i.estimated_cost, 0).toFixed(2)),
    context_tags: contextTags,
    weather_summary: weatherSnapshot ? {
      city: weatherSnapshot.city,
      temp_max: weatherSnapshot.temp_max,
      is_heatwave: weatherSnapshot.is_heatwave,
      is_rainy: weatherSnapshot.is_rainy,
      description: weatherSnapshot.weather_description
    } : null,
    items
  };
}

module.exports = { generateProcurementReport };
