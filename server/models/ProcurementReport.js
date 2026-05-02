// server/models/ProcurementReport.js
const mongoose = require('mongoose');

const procurementItemSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  product_name: String,
  category: String,
  current_stock: Number,
  avg_daily_velocity_7d: Number,
  avg_daily_velocity_30d: Number,
  days_until_stockout: Number,
  recommended_order_qty: Number,
  estimated_cost: Number,
  urgency: { type: String, enum: ['critical', 'soon', 'monitor', 'sufficient'] },
  reason_text: String,
  context_factors: [String] // e.g. ['Diwali in 8 days', 'Heatwave active', 'Salary week']
}, { _id: false });

const procurementReportSchema = new mongoose.Schema({
  generated_at: { type: Date, default: Date.now },
  generated_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  total_skus: Number,
  critical_count: Number,
  soon_count: Number,
  total_estimated_cost: Number,
  items: [procurementItemSchema],
  saved: { type: Boolean, default: false }
}, { timestamps: false });

procurementReportSchema.index({ generated_at: -1 });

module.exports = mongoose.model('ProcurementReport', procurementReportSchema);
