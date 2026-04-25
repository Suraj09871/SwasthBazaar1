const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.Mixed, default: 'guest' }, // can be ObjectId or 'guest'
  customer: {
    name: String,
    email: String,
    phone: String
  },
  items: [{
    name: String,
    price: Number,
    quantity: Number,
    image: String,
    seller: String
  }],
  shippingAddress: {
    line1: String,
    city: String,
    state: String,
    pincode: String
  },
  paymentMethod: { type: String, default: 'cod' },
  subtotal: { type: Number, required: true },
  tax: { type: Number, default: 0 },
  shipping: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  total: { type: Number, required: true },
  status: { 
    type: String, 
    default: 'confirmed',
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']
  },
  statusHistory: [{
    status: String,
    date: String,
    note: String
  }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);
