// server/controllers/productController.js
const Product = require('../models/Product');

exports.getAll = async (req, res) => {
  const { category, search, page = 1, limit = 50 } = req.query;
  const filter = { is_active: true };
  if (category) filter.category = category;
  if (search) filter.$text = { $search: search };

  const [products, total] = await Promise.all([
    Product.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(Number(limit)),
    Product.countDocuments(filter)
  ]);
  res.json({ success: true, products, total, page: Number(page), pages: Math.ceil(total / limit) });
};

exports.getById = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, product });
};

exports.create = async (req, res) => {
  const { name, category, unit, default_price, supplier_id, aliases } = req.body;
  if (!name || !category || default_price == null) {
    return res.status(400).json({ success: false, message: 'Name, category, and default_price are required' });
  }
  // Generate product_id
  const count = await Product.countDocuments();
  const product_id = `PROD-${String(count + 1).padStart(4, '0')}`;

  const product = await Product.create({
    product_id, name, category, unit: unit || 'pcs',
    default_price, supplier_id, aliases: aliases || []
  });
  res.status(201).json({ success: true, product });
};

exports.update = async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, product });
};

exports.getCategories = async (req, res) => {
  const categories = await Product.distinct('category', { is_active: true });
  res.json({ success: true, categories });
};
