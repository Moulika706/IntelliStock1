// server/controllers/batchController.js
const Batch = require('../models/Batch');
const Product = require('../models/Product');
const { recomputeFIFOPositions } = require('../services/fifoService');
const { computeDaysUntilExpiry, computeBatchStatus } = require('../services/expiryService');

exports.getAll = async (req, res) => {
  const { status, category, product_id, page = 1, limit = 50, sort = '-created_at' } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (product_id) filter.product_id = product_id;

  const [batches, total] = await Promise.all([
    Batch.find(filter).sort(sort).skip((page - 1) * limit).limit(Number(limit)).populate('product_id', 'name category unit'),
    Batch.countDocuments(filter)
  ]);
  res.json({ success: true, batches, total, page: Number(page), pages: Math.ceil(total / limit) });
};

exports.getById = async (req, res) => {
  const batch = await Batch.findById(req.params.id).populate('product_id', 'name category unit default_price');
  if (!batch) return res.status(404).json({ success: false, message: 'Batch not found' });
  res.json({ success: true, batch });
};

exports.create = async (req, res) => {
  const { product_id, quantity_received, purchase_price, selling_price, manufacture_date, expiry_date, location } = req.body;
  if (!product_id || !quantity_received || !manufacture_date || !expiry_date) {
    return res.status(400).json({ success: false, message: 'product_id, quantity_received, manufacture_date, and expiry_date are required' });
  }
  const product = await Product.findById(product_id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

  const daysLeft = computeDaysUntilExpiry(expiry_date);

  const batch = await Batch.create({
    product_id,
    product_name: product.name,
    category: product.category,
    quantity_received,
    quantity_remaining: quantity_received,
    purchase_price: purchase_price || product.default_price * 0.7,
    selling_price: selling_price || product.default_price,
    manufacture_date,
    expiry_date,
    days_until_expiry: daysLeft,
    status: computeBatchStatus(daysLeft, quantity_received),
    location: location || 'General'
  });

  // Recompute FIFO positions for this product
  await recomputeFIFOPositions(product_id);
  const updated = await Batch.findById(batch._id);

  res.status(201).json({ success: true, batch: updated });
};

exports.updateStatus = async (req, res) => {
  const { status } = req.body;
  if (!['active', 'near_expiry', 'critical', 'expired', 'sold_out'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status' });
  }
  const batch = await Batch.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!batch) return res.status(404).json({ success: false, message: 'Batch not found' });
  res.json({ success: true, batch });
};

exports.setDiscount = async (req, res) => {
  const { discount_price } = req.body;
  if (discount_price == null || discount_price < 0) {
    return res.status(400).json({ success: false, message: 'Valid discount_price is required' });
  }
  const batch = await Batch.findByIdAndUpdate(req.params.id, {
    discount_price,
    discount_set_at: new Date()
  }, { new: true });
  if (!batch) return res.status(404).json({ success: false, message: 'Batch not found' });
  res.json({ success: true, batch });
};

exports.getFIFOBatches = async (req, res) => {
  const batches = await Batch.find({
    product_id: req.params.product_id,
    status: { $nin: ['sold_out', 'expired'] }
  }).sort({ fifo_position: 1 });
  res.json({ success: true, batches });
};

exports.getStats = async (req, res) => {
  const [total, active, nearExpiry, critical, expired, soldOut] = await Promise.all([
    Batch.countDocuments(),
    Batch.countDocuments({ status: 'active' }),
    Batch.countDocuments({ status: 'near_expiry' }),
    Batch.countDocuments({ status: 'critical' }),
    Batch.countDocuments({ status: 'expired' }),
    Batch.countDocuments({ status: 'sold_out' })
  ]);
  res.json({ success: true, stats: { total, active, near_expiry: nearExpiry, critical, expired, sold_out: soldOut } });
};
