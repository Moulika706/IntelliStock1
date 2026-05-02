// server/models/WeatherSnapshot.js
const mongoose = require('mongoose');

const weatherSnapshotSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  city: { type: String },
  region: { type: String },
  temp_max: { type: Number },
  temp_min: { type: Number },
  temp_current: { type: Number },
  precipitation: { type: Number, default: 0 },
  weather_code: { type: Number },
  weather_description: { type: String },
  is_heatwave: { type: Boolean, default: false },  // temp_max > 35
  is_rainy: { type: Boolean, default: false },       // precipitation > 5mm
  fetched_at: { type: Date, default: Date.now }
}, { timestamps: false });

weatherSnapshotSchema.index({ date: -1 });

module.exports = mongoose.model('WeatherSnapshot', weatherSnapshotSchema);
