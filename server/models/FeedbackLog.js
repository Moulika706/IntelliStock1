// server/models/FeedbackLog.js
const mongoose = require('mongoose');

const feedbackLogSchema = new mongoose.Schema({
  batch_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true },
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  predicted_stockout_days: { type: Number },
  actual_stockout_days: { type: Number, default: null },
  predicted_expiry_risk: { type: Number },
  manager_override_note: { type: String },
  override_reason: {
    type: String,
    enum: ['local_event', 'promotion', 'supplier_delay', 'festival', 'weather', 'other'],
    required: true
  },
  logged_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  logged_at: { type: Date, default: Date.now },
  used_in_retraining: { type: Boolean, default: false }
}, { timestamps: false });

// Append-only — no updates
feedbackLogSchema.index({ used_in_retraining: 1 });
feedbackLogSchema.index({ logged_at: -1 });

module.exports = mongoose.model('FeedbackLog', feedbackLogSchema);
