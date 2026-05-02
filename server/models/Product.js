// server/models/Product.js
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  product_id: { type: String, unique: true, required: true },
  name: { type: String, required: true, trim: true },
  aliases: [{ type: String }],
  category: {
    type: String,
    required: true,
    enum: ['Beverages', 'Dairy', 'Snacks', 'Grains', 'Personal Care', 'Cleaning', 'Bakery', 'Frozen', 'Condiments', 'Instant Food', 'Confectionery', 'Other']
  },
  unit: { type: String, enum: ['ml', 'g', 'pcs', 'kg', 'L'], default: 'pcs' },
  default_price: { type: Number, required: true, min: 0 },
  supplier_id: { type: String },
  // Category avg price (updated periodically for ML features)
  category_avg_price: { type: Number, default: 0 },
  // Whether this product historically spikes in summer/winter/festivals
  seasonal_flag: { type: Boolean, default: false },
  is_active: { type: Boolean, default: true }
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

productSchema.index({ name: 'text', aliases: 'text' });
productSchema.index({ category: 1 });

module.exports = mongoose.model('Product', productSchema);
