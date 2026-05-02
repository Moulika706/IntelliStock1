// server/controllers/authController.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
}

exports.register = async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
  }
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ success: false, message: 'Email already registered' });
  }
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password_hash: password, // hashed by pre-save hook
    role: role || 'cashier'
  });
  const token = signToken(user._id);
  res.status(201).json({ success: true, token, user });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password_hash');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }
  user.last_login = new Date();
  await user.save();
  const token = signToken(user._id);
  res.json({ success: true, token, user: user.toJSON() });
};

exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

exports.updateLocation = async (req, res) => {
  const { city, latitude, longitude, region } = req.body;
  if (!city || latitude == null || longitude == null) {
    return res.status(400).json({ success: false, message: 'City, latitude, and longitude are required' });
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { store_location: { city, latitude, longitude, region: region || '' } },
    { new: true }
  );
  res.json({ success: true, user });
};
