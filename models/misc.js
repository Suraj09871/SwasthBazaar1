const mongoose = require('mongoose');

const newsletterSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  subscribedAt: { type: Date, default: Date.now }
});

const contactSchema = new mongoose.Schema({
  type: { type: String, default: 'contact' },
  name: String,
  email: String,
  phone: String,
  subject: String,
  message: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = {
  Newsletter: mongoose.model('Newsletter', newsletterSchema),
  Contact: mongoose.model('Contact', contactSchema)
};
