// server/crons/dailyExpirySweep.js
const cron = require('node-cron');
const { runExpirySweep } = require('../services/expiryService');
const { fetchAndCacheWeather } = require('../services/weatherService');
const User = require('../models/User');

function startExpirySweepCron() {
  const schedule = process.env.CRON_EXPIRY_SWEEP || '0 0 * * *';
  console.log(`[Cron] Daily Expiry Sweep scheduled: ${schedule}`);

  cron.schedule(schedule, async () => {
    console.log('[Cron] Running daily expiry sweep...');
    try {
      // Also fetch weather during sweep
      const manager = await User.findOne({ role: 'manager' });
      if (manager?.store_location) {
        const { latitude, longitude, city, region } = manager.store_location;
        await fetchAndCacheWeather(latitude, longitude, city, region);
      }

      const result = await runExpirySweep();
      console.log('[Cron] Expiry sweep complete:', result);
    } catch (err) {
      console.error('[Cron] Expiry sweep error:', err);
    }
  });
}

module.exports = { startExpirySweepCron };
