require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const Product = require('../models/Product');

const products = [
  { name: 'Digital Stethoscope', category: 'Diagnostic', price: 4999, originalPrice: 6999, image: 'images/products/Digital Stethoscope.jpg', rating: 4.8, reviews: 234, seller: 'MedTech India', stock: 50, featured: true, description: 'Professional digital stethoscope with Bluetooth connectivity and noise cancellation.' },
  { name: 'Digital Blood Pressure Monitor', category: 'Monitoring', price: 2499, originalPrice: 3499, image: 'images/products/Digital Blood Pressure Monitor.jpg', rating: 4.7, reviews: 412, seller: 'HealthCare Plus', stock: 80, featured: true, description: 'Clinically validated automatic blood pressure monitor with memory function.' },
  { name: 'Pulse Oximeter', category: 'Monitoring', price: 999, originalPrice: 1499, image: 'images/products/Pulse Oximeter.jpg', rating: 4.6, reviews: 876, seller: 'SwasthBazaar', stock: 200, featured: true, description: 'Fast and accurate fingertip pulse oximeter with LED display.' },
  { name: 'Glucometer Kit', category: 'Diagnostic', price: 1299, originalPrice: 1999, image: 'images/products/Gulcometer.jpg', rating: 4.5, reviews: 654, seller: 'DiabCare India', stock: 120, featured: true, description: 'Complete blood glucose monitoring kit with 25 test strips.' },
  { name: 'Infrared Thermometer', category: 'Diagnostic', price: 899, originalPrice: 1299, image: 'images/products/Infrared Thermometer.jpg', rating: 4.4, reviews: 321, seller: 'SwasthBazaar', stock: 150, featured: false, description: 'Non-contact infrared thermometer for accurate temperature readings in 1 second.' },
  { name: 'Nebulizer Machine', category: 'Respiratory', price: 1999, originalPrice: 2999, image: 'images/products/Nebulizer.jpg', rating: 4.6, reviews: 198, seller: 'RespiCare', stock: 60, featured: true, description: 'Compact and quiet nebulizer for respiratory therapy at home.' },
  { name: 'Wheelchair Standard', category: 'Mobility', price: 8999, originalPrice: 12999, image: 'images/products/Wheelchair.jpg', rating: 4.5, reviews: 87, seller: 'MobilityPlus', stock: 25, featured: false, description: 'Lightweight folding wheelchair with padded armrests and footrests.' },
  { name: 'First Aid Kit Deluxe', category: 'First Aid', price: 699, originalPrice: 999, image: 'images/products/firstaid kit.jpeg', rating: 4.3, reviews: 543, seller: 'SwasthBazaar', stock: 300, featured: false, description: 'Complete 120-piece first aid kit for home and travel emergencies.' },
  { name: 'Hospital Bed (Manual)', category: 'Hospital Equipment', price: 24999, originalPrice: 34999, image: 'images/products/Hospital Bed.jpg', rating: 4.7, reviews: 43, seller: 'MedTech India', stock: 10, featured: false, description: 'Adjustable manual hospital bed with side rails and height adjustment.' },
  { name: 'Portable ECG Monitor', category: 'Cardiac', price: 12999, originalPrice: 17999, image: 'images/products/Portable ECG Monitor.jpg', rating: 4.8, reviews: 112, seller: 'HeartCare Pro', stock: 30, featured: true, description: '12-lead portable ECG monitor with Bluetooth sync to smartphones.' },
  { name: 'Surgical Kit Professional', category: 'Surgical', price: 3499, originalPrice: 4999, image: 'images/products/surgical kit.jpeg', rating: 4.5, reviews: 76, seller: 'SurgicalPro', stock: 45, featured: false, description: 'Professional stainless steel surgical instrument set for clinical use.' },
  { name: 'Portable Ultrasound Machine', category: 'Diagnostic', price: 89999, originalPrice: 120000, image: 'images/products/Portable Ultrasound Machine.jpg', rating: 4.9, reviews: 28, seller: 'MedTech India', stock: 5, featured: true, description: 'Handheld portable ultrasound machine with wireless probe.' },
  { name: 'Defibrillator AED', category: 'Emergency', price: 45999, originalPrice: 59999, image: 'images/products/Defibrillator.jpg', rating: 4.9, reviews: 19, seller: 'EmergencyCare', stock: 8, featured: false, description: 'Automated External Defibrillator with voice guidance for emergency use.' },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const count = await Product.countDocuments();
    if (count > 0) {
      console.log(`ℹ️  Database already has ${count} products. Skipping seed.`);
      console.log('   To re-seed, run: node seeds/products.js --force');
      if (!process.argv.includes('--force')) {
        await mongoose.disconnect();
        return;
      }
      await Product.deleteMany({});
      console.log('🗑️  Cleared existing products');
    }

    await Product.insertMany(products);
    console.log(`✅ Seeded ${products.length} products successfully!`);
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
  } catch (err) {
    console.error('❌ Seed error:', err);
    process.exit(1);
  }
}

seed();
