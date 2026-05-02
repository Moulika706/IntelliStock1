// server/crons/weeklyRetrain.js
const cron = require('node-cron');
const FeedbackLog = require('../models/FeedbackLog');
const mlService = require('../services/mlService');

function startWeeklyRetrainCron() {
  const schedule = process.env.CRON_RETRAIN || '0 2 * * 0';
  console.log(`[Cron] Weekly Retrain scheduled: ${schedule}`);

  cron.schedule(schedule, async () => {
    console.log('[Cron] Checking if retraining is needed...');
    try {
      const unusedFeedback = await FeedbackLog.find({ used_in_retraining: false });
      if (unusedFeedback.length < 50) {
        console.log(`[Cron] Not enough feedback for retraining (${unusedFeedback.length}/50). Skipping.`);
        return;
      }

      console.log(`[Cron] Triggering retraining with ${unusedFeedback.length} feedback records...`);
      const result = await mlService.triggerRetrain(unusedFeedback.map(f => f.toObject()));

      // Mark feedback as used
      await FeedbackLog.updateMany(
        { _id: { $in: unusedFeedback.map(f => f._id) } },
        { used_in_retraining: true }
      );

      console.log('[Cron] Retraining complete:', result);
    } catch (err) {
      console.error('[Cron] Retraining error:', err);
    }
  });
}

module.exports = { startWeeklyRetrainCron };
