// server/controllers/salesController.js
const Batch = require('../models/Batch');
const Product = require('../models/Product');
const BillingData = require('../models/BillingData');
const { checkFIFOCompliance } = require('../services/fifoService');
const { computeDaysUntilExpiry } = require('../services/expiryService');
const { generateSuggestion, getSeverityLevel } = require('../services/suggestionEngine');
const { v4: uuidv4 } = require('uuid');

exports.scan = async (req, res) => {
  const { product_id, batch_id } = req.body;
  if (!product_id) return res.status(400).json({ success: false, message: 'product_id is required' });

  const product = await Product.findById(product_id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

  // Get the batch (scanned or FIFO-preferred)
  let batch;
  if (batch_id) {
    batch = await Batch.findById(batch_id);
  } else {
    // Default to FIFO position 1
    batch = await Batch.findOne({
      product_id,
      status: { $nin: ['sold_out', 'expired'] }
    }).sort({ fifo_position: 1 });
  }

  if (!batch) return res.status(404).json({ success: false, message: 'No active batch found for this product' });

  // FIFO check
  const fifoResult = await checkFIFOCompliance(batch._id, product_id);

  // Expiry status
  const daysLeft = computeDaysUntilExpiry(batch.expiry_date);
  const severity = getSeverityLevel(daysLeft);
  const suggest_quick_sell = severity === 'orange' || severity === 'red' || severity === 'critical';

  res.json({
    success: true,
    product: { _id: product._id, name: product.name, category: product.category, unit: product.unit },
    batch: {
      _id: batch._id,
      batch_id: batch.batch_id,
      quantity_remaining: batch.quantity_remaining,
      selling_price: batch.selling_price,
      discount_price: batch.discount_price,
      expiry_date: batch.expiry_date,
      days_until_expiry: daysLeft,
      status: batch.status,
      location: batch.location
    },
    fifo: fifoResult,
    expiry: {
      severity,
      days_until_expiry: daysLeft,
      suggest_quick_sell,
      discount_available: batch.discount_price != null
    }
  });
};

exports.complete = async (req, res) => {
  const { batch_id, product_id, quantity_sold, sell_type } = req.body;
  if (!batch_id || !product_id || !quantity_sold) {
    return res.status(400).json({ success: false, message: 'batch_id, product_id, and quantity_sold are required' });
  }

  const batch = await Batch.findById(batch_id);
  if (!batch) return res.status(404).json({ success: false, message: 'Batch not found' });
  if (batch.quantity_remaining < quantity_sold) {
    return res.status(400).json({ success: false, message: `Only ${batch.quantity_remaining} units available in this batch` });
  }

  const fifoResult = await checkFIFOCompliance(batch._id, product_id);
  const unit_price = sell_type === 'discounted' && batch.discount_price ? batch.discount_price : batch.selling_price;
  const total_amount = unit_price * quantity_sold;

  // Generate transaction ID
  const transaction_id = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

  const product = await Product.findById(product_id);
  const billing = await BillingData.create({
    transaction_id,
    batch_id: batch._id,
    product_id,
    cashier_id: req.user._id,
    quantity_sold,
    unit_price,
    total_amount,
    sell_type: sell_type || 'standard',
    fifo_compliant: fifoResult.compliant,
    fifo_alert_shown: !fifoResult.compliant,
    product_name: product?.name || batch.product_name,
    category: product?.category || batch.category
  });

  // Update batch quantity
  batch.quantity_remaining -= quantity_sold;
  if (batch.quantity_remaining <= 0) {
    batch.status = 'sold_out';
    batch.quantity_remaining = 0;
  }
  await batch.save();

  res.json({
    success: true,
    transaction: billing,
    batch_remaining: batch.quantity_remaining,
    fifo_compliant: fifoResult.compliant
  });
};

exports.getHistory = async (req, res) => {
  const { page = 1, limit = 50, product_id, cashier_id } = req.query;
  const filter = {};
  if (product_id) filter.product_id = product_id;
  if (cashier_id) filter.cashier_id = cashier_id;

  const [transactions, total] = await Promise.all([
    BillingData.find(filter).sort({ sold_at: -1 }).skip((page - 1) * limit).limit(Number(limit)),
    BillingData.countDocuments(filter)
  ]);
  res.json({ success: true, transactions, total, page: Number(page), pages: Math.ceil(total / limit) });
};

exports.getVelocity = async (req, res) => {
  const { product_id } = req.params;
  const { days = 30 } = req.query;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const data = await BillingData.aggregate([
    { $match: { product_id: require('mongoose').Types.ObjectId.createFromHexString(product_id), sold_at: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$sold_at' } },
        total_sold: { $sum: '$quantity_sold' },
        revenue: { $sum: '$total_amount' },
        transactions: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  const totalSold = data.reduce((s, d) => s + d.total_sold, 0);
  res.json({
    success: true,
    velocity: {
      daily_data: data,
      avg_daily: parseFloat((totalSold / Math.max(days, 1)).toFixed(2)),
      total_sold: totalSold,
      period_days: Number(days)
    }
  });
};

exports.getFIFOViolations = async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const [violations, total] = await Promise.all([
    BillingData.find({ fifo_compliant: false }).sort({ sold_at: -1 }).skip((page - 1) * limit).limit(Number(limit)),
    BillingData.countDocuments({ fifo_compliant: false })
  ]);
  res.json({ success: true, violations, total, page: Number(page), pages: Math.ceil(total / limit) });
};
