// server/services/mlService.js
// Axios wrapper for Python FastAPI ML microservice

const axios = require('axios');

const ML_URL = process.env.PYTHON_ML_SERVICE_URL || 'http://localhost:8000';
const client = axios.create({ baseURL: ML_URL, timeout: 30000 });

async function healthCheck() {
  try {
    const { data } = await client.get('/ml/health');
    return data;
  } catch (err) {
    return { status: 'unavailable', error: err.message };
  }
}

async function predictBatch(batchData, salesHistory) {
  try {
    const { data } = await client.post('/ml/predict', { batch: batchData, sales_history: salesHistory });
    return data;
  } catch (err) {
    console.error('[MLService] Predict failed:', err.message);
    return null;
  }
}

async function cleanCSV(filePath, uploadType, canonicalNames) {
  try {
    const { data } = await client.post('/ml/clean', {
      file_path: filePath,
      upload_type: uploadType,
      canonical_names: canonicalNames
    });
    return data;
  } catch (err) {
    console.error('[MLService] Clean failed:', err.message);
    throw new Error(`ML cleaning service error: ${err.message}`);
  }
}

async function triggerRetrain(feedbackData) {
  try {
    const { data } = await client.post('/ml/retrain', { feedback_data: feedbackData });
    return data;
  } catch (err) {
    console.error('[MLService] Retrain failed:', err.message);
    throw new Error(`ML retraining failed: ${err.message}`);
  }
}

async function getModelInfo() {
  try {
    const { data } = await client.get('/ml/model-info');
    return data;
  } catch (err) {
    return { status: 'unavailable', version: 'unknown', error: err.message };
  }
}

module.exports = { healthCheck, predictBatch, cleanCSV, triggerRetrain, getModelInfo };
