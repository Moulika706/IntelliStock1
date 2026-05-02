// server/models/CleaningReport.js
const mongoose = require('mongoose');

const changeSchema = new mongoose.Schema({
  row: Number,
  field: String,
  original_value: String,
  normalised_value: String,
  change_type: {
    type: String,
    enum: ['name_alias', 'unit_standardise', 'price_imputed', 'duplicate_merged', 'date_fixed', 'other']
  }
}, { _id: false });

const cleaningReportSchema = new mongoose.Schema({
  upload_id: { type: String, unique: true, required: true },
  original_filename: { type: String, required: true },
  upload_type: { type: String, enum: ['inventory', 'billing'], required: true },
  uploaded_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  uploaded_at: { type: Date, default: Date.now },
  total_rows: { type: Number, default: 0 },
  cleaned_rows: { type: Number, default: 0 },
  error_rows: { type: Number, default: 0 },
  changes: [changeSchema],
  status: { type: String, enum: ['success', 'partial', 'failed'], default: 'success' },
  committed: { type: Boolean, default: false } // true after manager confirms
}, { timestamps: false });

module.exports = mongoose.model('CleaningReport', cleaningReportSchema);
