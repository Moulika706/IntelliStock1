// server/models/BillingData.js
const mongoose = require('mongoose');

const billingDataSchema = new mongoose.Schema({
  transaction_id: { type: String, unique: true, required: true },
  batch_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true },
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  cashier_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  quantity_sold: { type: Number, required: true, min: 1 },
  unit_price: { type: Number, required: true },
  total_amount: { type: Number, required: true },
  sell_type: { type: String, enum: ['standard', 'discounted', 'regular'], default: 'standard' },
  sold_at: { type: Date, default: Date.now },
  fifo_compliant: { type: Boolean, default: true },
  fifo_alert_shown: { type: Boolean, default: false },
  // Denormalised for fast velocity queries
  product_name: { type: String },
  category: { type: String }
}, { timestamps: false });

billingDataSchema.index({ product_id: 1, sold_at: -1 });
billingDataSchema.index({ batch_id: 1 });
billingDataSchema.index({ sold_at: -1 });
billingDataSchema.index({ cashier_id: 1, sold_at: -1 });

module.exports = mongoose.model('BillingData', billingDataSchema);
