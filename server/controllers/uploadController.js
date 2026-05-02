// server/controllers/uploadController.js
const fs = require('fs');
const path = require('path');
const csv = require('csvtojson');
const Product = require('../models/Product');
const Batch = require('../models/Batch');
const BillingData = require('../models/BillingData');
const CleaningReport = require('../models/CleaningReport');
const mlService = require('../services/mlService');
const { computeDaysUntilExpiry, computeBatchStatus } = require('../services/expiryService');
const { recomputeFIFOPositions } = require('../services/fifoService');

exports.uploadInventory = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No CSV file uploaded' });

  const upload_id = `UPL-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

  try {
    // Try ML cleaning first
    const canonicalNames = await Product.distinct('name');
    let cleanResult;
    try {
      cleanResult = await mlService.cleanCSV(req.file.path, 'inventory', canonicalNames);
    } catch (mlErr) {
      // ML service unavailable — do basic CSV parsing
      console.log('[Upload] ML service unavailable, doing basic CSV parse');
      const rawRows = await csv().fromFile(req.file.path);
      cleanResult = { cleaned_data: rawRows, changes: [], error_rows: 0 };
    }

    const cleaned = cleanResult.cleaned_data || [];
    const changes = cleanResult.changes || [];
    const savedBatches = [];

    // Persist to database
    for (const item of cleaned) {
      const product = await Product.findOne({ name: item.product_name });
      if (product) {
        const batch = await Batch.create({
          product_id: product._id,
          product_name: product.name,
          category: product.category,
          quantity_received: item.quantity_received,
          quantity_remaining: item.quantity_received,
          purchase_price: item.purchase_price || (product.base_price * 0.7),
          selling_price: item.selling_price || product.base_price,
          manufacture_date: item.manufacture_date ? new Date(item.manufacture_date) : new Date(),
          expiry_date: item.expiry_date ? new Date(item.expiry_date) : new Date(Date.now() + 180 * 24 * 60 * 60 * 1000), // fallback 180 days
          unit: item.unit || product.unit
        });
        savedBatches.push(batch);
      }
    }

    if (savedBatches.length > 0) {
      await recomputeFIFOPositions();
    }

    // Save cleaning report
    const report = await CleaningReport.create({
      upload_id,
      original_filename: req.file.originalname,
      upload_type: 'inventory',
      uploaded_by: req.user._id,
      total_rows: cleaned.length + (cleanResult.error_rows || 0),
      cleaned_rows: savedBatches.length,
      error_rows: (cleaned.length - savedBatches.length) + (cleanResult.error_rows || 0),
      changes,
      status: cleanResult.error_rows > 0 ? 'partial' : 'success'
    });

    res.json({
      success: true,
      report,
      preview: cleaned.slice(0, 20),
      total_cleaned: savedBatches.length,
      data_length: savedBatches.length,
      cleaning_stats: {
        changes_made: changes.length,
        error_rows: (cleaned.length - savedBatches.length) + (cleanResult.error_rows || 0)
      },
      message: `Upload processed. ${savedBatches.length} batches created.`
    });
  } catch (err) {
    console.error('[Upload] Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.uploadBilling = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No CSV file uploaded' });

  const upload_id = `UPL-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

  try {
    const rawRows = await csv().fromFile(req.file.path);
    const billingRecords = [];
    const today = new Date();

    // Persist to database
    for (const row of rawRows) {
      // Find product by name (fuzzy logic is already in headers mapping usually)
      const productName = row['Product Name'] || row['product'] || row['item'];
      const product = await Product.findOne({ name: productName });
      
      if (product) {
        // Find any active batch for this product (to satisfy schema requirement)
        let batch = await Batch.findOne({ product_id: product._id, status: 'active' });
        if (!batch) batch = await Batch.findOne({ product_id: product._id });

        const qty = parseInt(row['Quantity Sold'] || row['qty'] || 1);
        const price = parseFloat(row['Total Amount'] || row['total'] || product.base_price);
        const date = row['Sold At'] || row['date'] ? new Date(row['Sold At'] || row['date']) : today;

        billingRecords.push({
          transaction_id: `TXN-BULK-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          product_id: product._id,
          product_name: product.name,
          category: product.category,
          batch_id: batch ? batch._id : product._id, // fallback if no batch
          cashier_id: req.user._id, // associate with uploading manager
          quantity_sold: qty,
          unit_price: price / qty,
          total_amount: price,
          sold_at: date,
          sell_type: 'regular'
        });
      }
    }

    if (billingRecords.length > 0) {
      const chunkSize = 500;
      for (let i = 0; i < billingRecords.length; i += chunkSize) {
        const chunk = billingRecords.slice(i, i + chunkSize);
        // Using insertMany with unique transaction_id generation per item
        await BillingData.insertMany(chunk);
      }
    }

    const report = await CleaningReport.create({
      upload_id,
      original_filename: req.file.originalname,
      upload_type: 'billing',
      uploaded_by: req.user._id,
      total_rows: rawRows.length,
      cleaned_rows: billingRecords.length,
      error_rows: rawRows.length - billingRecords.length,
      changes: [],
      status: 'success'
    });

    res.json({ 
      success: true, 
      report, 
      preview: rawRows.slice(0, 20), 
      total_cleaned: billingRecords.length,
      message: `${billingRecords.length} billing records imported.`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getReports = async (req, res) => {
  const reports = await CleaningReport.find().sort({ uploaded_at: -1 }).populate('uploaded_by', 'name email');
  res.json({ success: true, reports });
};

exports.getReportById = async (req, res) => {
  const report = await CleaningReport.findById(req.params.id).populate('uploaded_by', 'name email');
  if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
  res.json({ success: true, report });
};
