// server/scripts/seed.js
// Seeds realistic Indian retail data for demo purposes
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');
const Batch = require('../models/Batch');
const BillingData = require('../models/BillingData');
const VelocitySnapshot = require('../models/VelocitySnapshot');

const PRODUCTS = [
  { product_id: 'PROD-0001', name: 'Coca-Cola 500ml', category: 'Beverages', unit: 'ml', default_price: 40, aliases: ['Coke 500ml', 'Coca Cola .5L', 'COLA 500'] },
  { product_id: 'PROD-0002', name: 'Pepsi 500ml', category: 'Beverages', unit: 'ml', default_price: 40, aliases: ['PEPSI 500', 'Pepsi Cola 500ml'] },
  { product_id: 'PROD-0003', name: 'Amul Milk 500ml', category: 'Dairy', unit: 'ml', default_price: 30, aliases: ['Amul Full Cream 500', 'AMUL MILK'] },
  { product_id: 'PROD-0004', name: 'Amul Butter 100g', category: 'Dairy', unit: 'g', default_price: 56, aliases: ['AMUL BUTTER', 'Amul Butter 100gm'] },
  { product_id: 'PROD-0005', name: 'Parle-G Biscuits 250g', category: 'Snacks', unit: 'g', default_price: 25, aliases: ['Parle G 250', 'PARLE GLUCOSE'] },
  { product_id: 'PROD-0006', name: 'Maggi Noodles 70g', category: 'Instant Food', unit: 'g', default_price: 14, aliases: ['MAGGI 2MIN', 'Maggi Instant Noodles'] },
  { product_id: 'PROD-0007', name: 'Lays Classic Salted 52g', category: 'Snacks', unit: 'g', default_price: 20, aliases: ['LAYS SALTED', 'Lays Chips 52g'] },
  { product_id: 'PROD-0008', name: 'Britannia Bread 400g', category: 'Bakery', unit: 'g', default_price: 45, aliases: ['BRITANNIA BREAD', 'White Bread 400g'] },
  { product_id: 'PROD-0009', name: 'Dettol Soap 75g', category: 'Personal Care', unit: 'g', default_price: 42, aliases: ['DETTOL ORIGINAL', 'Dettol Bath Soap'] },
  { product_id: 'PROD-0010', name: 'Surf Excel 1kg', category: 'Cleaning', unit: 'g', default_price: 199, aliases: ['SURF EXCEL 1KG', 'Surf Washing Powder'] },
  { product_id: 'PROD-0011', name: 'Thums Up 750ml', category: 'Beverages', unit: 'ml', default_price: 45, aliases: ['THUMS UP', 'Thumbs Up 750'] },
  { product_id: 'PROD-0012', name: 'Haldiram Namkeen 200g', category: 'Snacks', unit: 'g', default_price: 50, aliases: ['HALDIRAM BHUJIA', 'Haldirams Mixture'] },
  { product_id: 'PROD-0013', name: 'Mother Dairy Curd 400g', category: 'Dairy', unit: 'g', default_price: 35, aliases: ['MOTHER DAIRY DAHI', 'MD Curd'] },
  { product_id: 'PROD-0014', name: 'Cadbury Dairy Milk 50g', category: 'Confectionery', unit: 'g', default_price: 50, aliases: ['CDM 50g', 'Dairy Milk Chocolate'] },
  { product_id: 'PROD-0015', name: 'Aashirvaad Atta 5kg', category: 'Grains', unit: 'kg', default_price: 280, aliases: ['AASHIRVAAD 5KG', 'ITC Atta'] },
  { product_id: 'PROD-0016', name: 'Tropicana Orange Juice 1L', category: 'Beverages', unit: 'ml', default_price: 110, aliases: ['TROPICANA OJ', 'Tropicana 1 Litre'] },
  { product_id: 'PROD-0017', name: 'Kissan Tomato Ketchup 500g', category: 'Condiments', unit: 'g', default_price: 115, aliases: ['KISSAN KETCHUP', 'Tomato Sauce 500g'] },
  { product_id: 'PROD-0018', name: 'Kwality Walls Cornetto', category: 'Frozen', unit: 'pcs', default_price: 40, aliases: ['CORNETTO ICE CREAM', 'KW Cornetto'] },
  { product_id: 'PROD-0019', name: 'Red Bull 250ml', category: 'Beverages', unit: 'ml', default_price: 125, aliases: ['REDBULL', 'Red Bull Energy'] },
  { product_id: 'PROD-0020', name: 'Bisleri Water 1L', category: 'Beverages', unit: 'ml', default_price: 20, aliases: ['BISLERI 1L', 'Mineral Water'] },
];

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Batch.deleteMany({}),
      BillingData.deleteMany({}),
      VelocitySnapshot.deleteMany({})
    ]);
    console.log('🗑️  Cleared existing data');

    // Create users
    const manager = await User.create({
      name: 'Rajesh Kumar',
      email: 'manager@intellistock.in',
      password_hash: 'Manager@123',
      role: 'manager',
      store_location: { city: 'Mumbai', latitude: 19.076, longitude: 72.8777, region: 'Maharashtra' }
    });

    const cashier = await User.create({
      name: 'Priya Sharma',
      email: 'cashier@intellistock.in',
      password_hash: 'Cashier@123',
      role: 'cashier'
    });
    console.log('👤 Created users: manager@intellistock.in / Manager@123, cashier@intellistock.in / Cashier@123');

    // Create products
    const products = await Product.insertMany(PRODUCTS);
    console.log(`📦 Created ${products.length} products`);

    // Create batches with varying expiry stages
    const batchDefs = [];
    const aisles = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2'];
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    let batchCounter = 1;

    for (const prod of products) {
      const numBatches = Math.floor(Math.random() * 3) + 1; // 1-3 batches per product
      for (let i = 0; i < numBatches; i++) {
        const scenarioRoll = Math.random();
        let manufacture_date, expiry_date;

        if (scenarioRoll < 0.1) {
          // Already expired
          manufacture_date = daysAgo(120);
          expiry_date = daysAgo(Math.floor(Math.random() * 3) + 1);
        } else if (scenarioRoll < 0.25) {
          // Critical: 1-6 days
          manufacture_date = daysAgo(90);
          expiry_date = daysFromNow(Math.floor(Math.random() * 6) + 1);
        } else if (scenarioRoll < 0.40) {
          // Orange: 7-14 days
          manufacture_date = daysAgo(75);
          expiry_date = daysFromNow(Math.floor(Math.random() * 8) + 7);
        } else if (scenarioRoll < 0.55) {
          // Yellow: 15-30 days
          manufacture_date = daysAgo(60);
          expiry_date = daysFromNow(Math.floor(Math.random() * 16) + 15);
        } else {
          // Green: 31+ days
          manufacture_date = daysAgo(30);
          expiry_date = daysFromNow(Math.floor(Math.random() * 150) + 31);
        }

        const qty = Math.floor(Math.random() * 100) + 10;
        const sold = Math.floor(Math.random() * (qty * 0.6));
        const daysLeft = Math.floor((expiry_date - new Date()) / (1000 * 60 * 60 * 24));

        let status = 'active';
        if (daysLeft <= 0) status = 'expired';
        else if (daysLeft <= 6) status = 'critical';
        else if (daysLeft <= 14) status = 'near_expiry';

        batchDefs.push({
          batch_id: `BATCH-${dateStr}-${String(batchCounter++).padStart(4, '0')}`,
          product_id: prod._id,
          product_name: prod.name,
          category: prod.category,
          quantity_received: qty,
          quantity_remaining: Math.max(qty - sold, 1),
          purchase_price: Math.round(prod.default_price * 0.7),
          selling_price: prod.default_price,
          manufacture_date,
          expiry_date,
          days_until_expiry: daysLeft,
          status,
          location: aisles[Math.floor(Math.random() * aisles.length)],
          fifo_position: i + 1
        });
      }
    }

    const batches = await Batch.insertMany(batchDefs);
    console.log(`📦 Created ${batches.length} batches`);

    // Generate 365 days of velocity snapshots for seasonal AI
    console.log('📊 Generating 365-day velocity history...');
    const velocityDocs = [];
    for (const prod of products) {
      const baseVelocity = Math.random() * 8 + 2; // 2-10 units/day base
      for (let d = 365; d >= 0; d--) {
        const date = daysAgo(d);
        date.setHours(0, 0, 0, 0);
        const day = date.getDay();
        const month = date.getMonth();
        // Weekend boost
        let multiplier = (day === 0 || day === 6) ? 1.3 : 1.0;
        // Summer boost for beverages
        if (prod.category === 'Beverages' && (month >= 3 && month <= 6)) multiplier *= 1.4;
        // Festival season boost (Oct-Nov)
        if (month >= 9 && month <= 10) multiplier *= 1.5;
        // Salary week boost (1-7 of month)
        if (date.getDate() <= 7) multiplier *= 1.2;
        // Some randomness
        multiplier *= (0.7 + Math.random() * 0.6);

        const qty = Math.max(0, Math.round(baseVelocity * multiplier));
        velocityDocs.push({
          product_id: prod._id,
          product_name: prod.name,
          category: prod.category,
          date,
          quantity_sold: qty,
          revenue: qty * prod.default_price,
          transaction_count: Math.ceil(qty / 2),
          context_tags: {
            is_weekend: day === 0 || day === 6,
            is_salary_week: date.getDate() <= 7
          }
        });
      }
    }
    // Insert in chunks
    for (let i = 0; i < velocityDocs.length; i += 500) {
      await VelocitySnapshot.insertMany(velocityDocs.slice(i, i + 500));
    }
    console.log(`📊 Created ${velocityDocs.length} velocity snapshots`);

    // Generate some billing data (last 30 days)
    console.log('💰 Generating recent billing data...');
    const billingDocs = [];
    for (const batch of batches) {
      const sold = batch.quantity_received - batch.quantity_remaining;
      for (let s = 0; s < Math.min(sold, 20); s++) {
        const dAgo = Math.floor(Math.random() * 30);
        billingDocs.push({
          transaction_id: `TXN-SEED-${Date.now()}-${Math.random().toString(36).substr(2, 8)}`,
          batch_id: batch._id,
          product_id: batch.product_id,
          cashier_id: cashier._id,
          quantity_sold: Math.ceil(Math.random() * 3),
          unit_price: batch.selling_price,
          total_amount: batch.selling_price * Math.ceil(Math.random() * 3),
          sell_type: 'standard',
          sold_at: daysAgo(dAgo),
          fifo_compliant: Math.random() > 0.15,
          fifo_alert_shown: Math.random() > 0.8,
          product_name: batch.product_name,
          category: batch.category
        });
      }
    }
    if (billingDocs.length > 0) {
      for (let i = 0; i < billingDocs.length; i += 500) {
        await BillingData.insertMany(billingDocs.slice(i, i + 500));
      }
    }
    console.log(`💰 Created ${billingDocs.length} billing records`);

    console.log('\n✅ Seed complete!');
    console.log('👤 Manager: manager@intellistock.in / Manager@123');
    console.log('👤 Cashier: cashier@intellistock.in / Cashier@123');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err);
    process.exit(1);
  }
}

seed();
