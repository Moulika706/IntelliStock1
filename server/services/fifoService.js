// server/services/fifoService.js
const Batch = require('../models/Batch');

/**
 * Recompute FIFO positions for all active batches of a product.
 * Oldest manufacture_date = position 1 (sell first).
 */
async function recomputeFIFOPositions(product_id) {
  const batches = await Batch.find({
    product_id,
    status: { $nin: ['sold_out', 'expired'] }
  }).sort({ manufacture_date: 1 });

  for (let i = 0; i < batches.length; i++) {
    await Batch.findByIdAndUpdate(batches[i]._id, { fifo_position: i + 1 });
  }
  return batches.length;
}

/**
 * Check whether a scanned batch is FIFO-compliant.
 * Returns { compliant, alert }
 */
async function checkFIFOCompliance(scanned_batch_id, product_id) {
  const oldestBatch = await Batch.findOne({
    product_id,
    status: { $in: ['active', 'near_expiry', 'critical'] }
  }).sort({ fifo_position: 1 });

  if (!oldestBatch) return { compliant: true, alert: null };

  const compliant = oldestBatch._id.toString() === scanned_batch_id.toString();
  return {
    compliant,
    alert: compliant ? null : {
      type: 'fifo_violation',
      message: `⚠️ Older stock exists. Please sell Batch ${oldestBatch.batch_id} first (Location: ${oldestBatch.location}).`,
      correct_batch_id: oldestBatch.batch_id,
      correct_batch_location: oldestBatch.location,
      correct_batch_expiry: oldestBatch.expiry_date,
      scanned_batch_id
    }
  };
}

/**
 * Get FIFO-ordered batches for a product (oldest first)
 */
async function getFIFOOrderedBatches(product_id) {
  return Batch.find({
    product_id,
    status: { $nin: ['sold_out', 'expired'] }
  }).sort({ fifo_position: 1 });
}

module.exports = { recomputeFIFOPositions, checkFIFOCompliance, getFIFOOrderedBatches };
