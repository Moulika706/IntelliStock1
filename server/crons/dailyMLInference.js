// server/crons/dailyMLInference.js
const cron = require('node-cron');
const Batch = require('../models/Batch');
const BillingData = require('../models/BillingData');
const mlService = require('../services/mlService');
const { getContextTags } = require('../services/contextTagService');
const WeatherSnapshot = require('../models/WeatherSnapshot');

function startMLInferenceCron() {
  const schedule = process.env.CRON_ML_INFERENCE || '0 1 * * *';
  console.log(`[Cron] Daily ML Inference scheduled: ${schedule}`);

  cron.schedule(schedule, async () => {
    console.log('[Cron] Running daily ML inference...');
    try {
      const batches = await Batch.find({
        status: { $nin: ['sold_out', 'expired'] },
        quantity_remaining: { $gt: 0 }
      });

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const contextTags = getContextTags(today);
      const weather = await WeatherSnapshot.findOne({ date: today });

      let predicted = 0;
      for (const batch of batches) {
        // Get sales history for this product
        const since = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
        const salesHistory = await BillingData.find({
          product_id: batch.product_id,
          sold_at: { $gte: since }
        }).select('quantity_sold sold_at unit_price').lean();

        const batchData = {
          ...batch.toObject(),
          context_tags: contextTags,
          weather: weather ? weather.toObject() : null,
          category_avg_price: batch.selling_price // fallback
        };

        const result = await mlService.predictBatch(batchData, salesHistory);
        if (result) {
          await Batch.findByIdAndUpdate(batch._id, {
            predicted_stockout_days: result.predicted_stockout_days,
            expiry_risk_score: result.expiry_risk_score
          });
          predicted++;
        }
      }

      console.log(`[Cron] ML inference complete. Predicted ${predicted} batches.`);
    } catch (err) {
      console.error('[Cron] ML inference error:', err);
    }
  });
}

module.exports = { startMLInferenceCron };
