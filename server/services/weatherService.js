// server/services/weatherService.js
// Fetches weather from Open-Meteo (free, no API key) and caches in MongoDB

const axios = require('axios');
const WeatherSnapshot = require('../models/WeatherSnapshot');

// WMO Weather Code descriptions
const WEATHER_CODES = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Icy fog', 51: 'Light drizzle', 53: 'Drizzle',
  55: 'Heavy drizzle', 61: 'Slight rain', 63: 'Rain', 65: 'Heavy rain',
  71: 'Slight snow', 73: 'Snow', 75: 'Heavy snow', 80: 'Slight showers',
  81: 'Showers', 82: 'Heavy showers', 95: 'Thunderstorm', 99: 'Hail storm'
};

async function fetchAndCacheWeather(latitude, longitude, city = 'Store', region = '') {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Check cache first
  const existing = await WeatherSnapshot.findOne({ date: today, latitude, longitude });
  if (existing) return existing;

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,precipitation,weathercode,apparent_temperature&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FKolkata&forecast_days=1`;
    const { data } = await axios.get(url, { timeout: 8000 });

    const temp_max = data.daily?.temperature_2m_max?.[0] ?? data.current?.temperature_2m;
    const temp_min = data.daily?.temperature_2m_min?.[0] ?? data.current?.temperature_2m;
    const precipitation = data.daily?.precipitation_sum?.[0] ?? data.current?.precipitation ?? 0;
    const weather_code = data.current?.weathercode ?? 0;
    const temp_current = data.current?.temperature_2m;

    const snapshot = await WeatherSnapshot.findOneAndUpdate(
      { date: today, latitude, longitude },
      {
        date: today, latitude, longitude, city, region,
        temp_max, temp_min, temp_current, precipitation,
        weather_code,
        weather_description: WEATHER_CODES[weather_code] || 'Unknown',
        is_heatwave: temp_max > 35,
        is_rainy: precipitation > 5,
        fetched_at: new Date()
      },
      { upsert: true, new: true }
    );
    return snapshot;
  } catch (err) {
    console.error('[WeatherService] Failed to fetch weather:', err.message);
    // Return a neutral fallback so the rest of the system keeps working
    return {
      temp_max: 28, temp_min: 22, temp_current: 28, precipitation: 0,
      weather_code: 1, weather_description: 'Data unavailable',
      is_heatwave: false, is_rainy: false, city, region
    };
  }
}

async function getLatestWeather(latitude, longitude, city, region) {
  return fetchAndCacheWeather(latitude, longitude, city, region);
}

// Get weather impact on category demand
function getWeatherDemandMultiplier(category, weatherSnapshot) {
  if (!weatherSnapshot) return 1.0;
  const { is_heatwave, is_rainy, temp_max } = weatherSnapshot;

  const multipliers = {
    'Beverages': is_heatwave ? 1.4 : (temp_max > 30 ? 1.15 : 1.0),
    'Frozen': is_heatwave ? 1.3 : 1.0,
    'Instant Food': is_rainy ? 1.35 : 1.0,
    'Snacks': is_rainy ? 1.2 : 1.0,
    'Personal Care': is_heatwave ? 1.15 : 1.0,
    'Dairy': is_heatwave ? 0.9 : 1.0, // Dairy slows in heat (shorter shelf life concern)
  };
  return multipliers[category] || 1.0;
}

module.exports = { fetchAndCacheWeather, getLatestWeather, getWeatherDemandMultiplier };
