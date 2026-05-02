// server/controllers/procurementController.js
const { generateProcurementReport } = require('../services/procurementService');
const ProcurementReport = require('../models/ProcurementReport');

exports.generateReport = async (req, res) => {
  try {
    const report = await generateProcurementReport(req.user._id);
    res.json({ success: true, report });
  } catch (err) {
    console.error('[Procurement] Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.saveReport = async (req, res) => {
  try {
    const reportData = await generateProcurementReport(req.user._id);
    reportData.saved = true;
    const saved = await ProcurementReport.create(reportData);
    res.status(201).json({ success: true, report: saved });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getSavedReports = async (req, res) => {
  const reports = await ProcurementReport.find({ saved: true })
    .sort({ generated_at: -1 })
    .populate('generated_by', 'name');
  res.json({ success: true, reports });
};

exports.getReportById = async (req, res) => {
  const report = await ProcurementReport.findById(req.params.id).populate('generated_by', 'name');
  if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
  res.json({ success: true, report });
};
