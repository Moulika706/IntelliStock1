// server/app.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const compression = require('compression');
const mongoose = require('mongoose');
const path = require('path');

// Import crons
const { startExpirySweepCron } = require('./crons/dailyExpirySweep');
const { startMLInferenceCron } = require('./crons/dailyMLInference');
const { startWeeklyRetrainCron } = require('./crons/weeklyRetrain');

const app = express();

// Middleware
app.use(cors());
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploads directory
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/batches', require('./routes/batches'));
app.use('/api/sales', require('./routes/sales'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/upload', require('./routes/uploads'));
app.use('/api/ml', require('./routes/ml'));
app.use('/api/procurement', require('./routes/procurement'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), uptime: process.uptime() });
});

// Dashboard summary endpoint
app.get('/api/dashboard/summary', require('./middleware/auth').verifyToken, async (req, res) => {
  const Batch = require('./models/Batch');
  const Product = require('./models/Product');
  const BillingData = require('./models/BillingData');
  const WeatherSnapshot = require('./models/WeatherSnapshot');
  const { getContextTags } = require('./services/contextTagService');
  const { computeDaysUntilExpiry, computeRiskScore } = require('./services/expiryService');
  const { getSeverityLevel } = require('./services/suggestionEngine');

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [totalProducts, totalBatches, activeBatches, allBatches, recentSales, weather] = await Promise.all([
    Product.countDocuments({ is_active: true }),
    Batch.countDocuments(),
    Batch.countDocuments({ status: { $nin: ['sold_out', 'expired'] } }),
    Batch.find({ status: { $nin: ['sold_out'] }, quantity_remaining: { $gt: 0 } }),
    BillingData.aggregate([
      { $match: { sold_at: { $gte: since7d } } },
      { $group: { _id: null, total_revenue: { $sum: '$total_amount' }, total_sold: { $sum: '$quantity_sold' }, transactions: { $sum: 1 } } }
    ]),
    WeatherSnapshot.findOne({ date: today })
  ]);

  // Alert summary
  const alertSummary = { critical: 0, red: 0, orange: 0, yellow: 0, green: 0 };
  for (const b of allBatches) {
    const daysLeft = computeDaysUntilExpiry(b.expiry_date);
    alertSummary[getSeverityLevel(daysLeft)]++;
  }

  const contextTags = getContextTags(today);
  const sales = recentSales[0] || { total_revenue: 0, total_sold: 0, transactions: 0 };

  res.json({
    success: true,
    summary: {
      total_products: totalProducts,
      total_batches: totalBatches,
      active_batches: activeBatches,
      alerts: alertSummary,
      total_at_risk: alertSummary.critical + alertSummary.red + alertSummary.orange + alertSummary.yellow,
      sales_7d: sales,
      context_tags: contextTags,
      weather: weather || null
    }
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[Error]', err);
  if (err.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: err.message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: 'Duplicate entry' });
  }
  res.status(err.status || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB connected successfully');
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      // Start cron jobs
      startExpirySweepCron();
      startMLInferenceCron();
      startWeeklyRetrainCron();
      console.log('⏰ All cron jobs started');
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

module.exports = app;
