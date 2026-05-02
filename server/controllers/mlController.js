// server/controllers/mlController.js
const mlService = require('../services/mlService');
const Batch = require('../models/Batch');
const FeedbackLog = require('../models/FeedbackLog');

exports.getPredictions = async (req, res) => {
  const batches = await Batch.find({
    status: { $nin: ['sold_out', 'expired'] },
    predicted_stockout_days: { $ne: null }
  }).sort({ expiry_risk_score: -1 });

  res.json({ success: true, predictions: batches });
};

exports.getModelInfo = async (req, res) => {
  const info = await mlService.getModelInfo();
  res.json({ success: true, model: info });
};

exports.triggerRetrain = async (req, res) => {
  const feedbackData = await FeedbackLog.find({ used_in_retraining: false });
  if (feedbackData.length < 10) {
    return res.status(400).json({
      success: false,
      message: `Need at least 10 unused feedback records. Currently have ${feedbackData.length}.`
    });
  }

  try {
    const result = await mlService.triggerRetrain(feedbackData.map(f => f.toObject()));
    // Mark feedback as used
    await FeedbackLog.updateMany(
      { _id: { $in: feedbackData.map(f => f._id) } },
      { used_in_retraining: true }
    );
    res.json({ success: true, result, feedback_used: feedbackData.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.postFeedback = async (req, res) => {
  const { batch_id, product_id, predicted_stockout_days, actual_stockout_days, predicted_expiry_risk, manager_override_note, override_reason } = req.body;
  if (!batch_id || !override_reason) {
    return res.status(400).json({ success: false, message: 'batch_id and override_reason are required' });
  }

  const feedback = await FeedbackLog.create({
    batch_id,
    product_id,
    predicted_stockout_days,
    actual_stockout_days,
    predicted_expiry_risk,
    manager_override_note,
    override_reason,
    logged_by: req.user._id
  });
  res.status(201).json({ success: true, feedback });
};

exports.getFeedback = async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const [logs, total] = await Promise.all([
    FeedbackLog.find().sort({ logged_at: -1 }).skip((page - 1) * limit).limit(Number(limit)).populate('logged_by', 'name'),
    FeedbackLog.countDocuments()
  ]);
  res.json({ success: true, logs, total, page: Number(page), pages: Math.ceil(total / limit) });
};

exports.mlHealth = async (req, res) => {
  const health = await mlService.healthCheck();
  res.json({ success: true, ...health });
};

exports.triggerInference = async (req, res) => {
  // Manual trigger for the ML prediction pipeline
  // Reuse logic from crons/dailyMLInference.js
  const BillingData = require('../models/BillingData');
  const WeatherSnapshot = require('../models/WeatherSnapshot');
  const { getContextTags } = require('../services/contextTagService');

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
      const since = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
      const salesHistory = await BillingData.find({
        product_id: batch.product_id,
        sold_at: { $gte: since }
      }).select('quantity_sold sold_at unit_price').lean();

      const batchData = {
        ...batch.toObject(),
        context_tags: contextTags,
        weather: weather ? weather.toObject() : null,
        category_avg_price: batch.selling_price 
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

    res.json({ success: true, message: `Inference complete. Processed ${predicted} batches.`, count: predicted });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
