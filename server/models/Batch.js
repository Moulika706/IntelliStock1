// server/models/Batch.js
const mongoose = require('mongoose');

const batchSchema = new mongoose.Schema({
  batch_id: { type: String, unique: true }, // auto-generated in pre-save
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  product_name: { type: String, required: true }, // denormalised
  category: { type: String, required: true }, // denormalised
  quantity_received: { type: Number, required: true, min: 1 },
  quantity_remaining: { type: Number, required: true, min: 0 },
  purchase_price: { type: Number, required: true, min: 0 },
  selling_price: { type: Number, required: true, min: 0 },
  discount_price: { type: Number, default: null },
  discount_set_at: { type: Date, default: null },
  manufacture_date: { type: Date, required: true },
  expiry_date: { type: Date, required: true },
  days_until_expiry: { type: Number, default: 0 }, // updated daily by cron
  received_at: { type: Date, default: Date.now },
  location: { type: String, default: 'General' }, // shelf/aisle
  status: {
    type: String,
    enum: ['active', 'near_expiry', 'critical', 'expired', 'sold_out'],
    default: 'active'
  },
  expiry_risk_score: { type: Number, default: 0, min: 0, max: 1 }, // 0.0–1.0 from ML
  predicted_stockout_days: { type: Number, default: null }, // from ML
  fifo_position: { type: Number, default: 1 }, // 1 = oldest = sell first
  alert_acknowledged: { type: Boolean, default: false },
  alert_action_taken: { type: String, default: null },
  alert_actioned_at: { type: Date, default: null }
}, { timestamps: { createdAt: 'created_at' } });

// Auto-generate batch_id before saving
batchSchema.pre('save', async function () {
  if (this.batch_id) return;
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const count = await mongoose.model('Batch').countDocuments({
    batch_id: { $regex: `^BATCH-${dateStr}-` }
  });
  this.batch_id = `BATCH-${dateStr}-${String(count + 1).padStart(3, '0')}`;
});

batchSchema.index({ product_id: 1, status: 1 });
batchSchema.index({ expiry_date: 1 });
batchSchema.index({ status: 1 });
batchSchema.index({ fifo_position: 1 });

module.exports = mongoose.model('Batch', batchSchema);
