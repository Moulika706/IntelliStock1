// server/models/VelocitySnapshot.js
// Daily aggregated sales velocity per product — used for Seasonal Demand AI
const mongoose = require('mongoose');

const velocitySnapshotSchema = new mongoose.Schema({
  product_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  product_name: { type: String },
  category: { type: String },
  date: { type: Date, required: true }, // date only (midnight UTC)
  quantity_sold: { type: Number, default: 0 },
  revenue: { type: Number, default: 0 },
  transaction_count: { type: Number, default: 0 },
  // Context tags active on this day
  context_tags: {
    is_weekend: Boolean,
    is_salary_week: Boolean,
    festival_name: String,
    festival_tier: { type: Number, default: 0 },
    weather_temp_max: Number,
    was_heatwave: Boolean
  }
}, { timestamps: false });

velocitySnapshotSchema.index({ product_id: 1, date: -1 });
velocitySnapshotSchema.index({ date: -1 });

module.exports = mongoose.model('VelocitySnapshot', velocitySnapshotSchema);
