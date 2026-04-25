const express = require('express');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const jwt = require('jsonwebtoken');

const router = express.Router();

function getUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
  } catch { return null; }
}

// POST /api/orders — Place an order
router.post('/', async (req, res) => {
  try {
    const { customer, shippingAddress, paymentMethod, items, discount = 0 } = req.body;
    const user = getUser(req);

    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }
    if (!customer || !shippingAddress) {
      return res.status(400).json({ message: 'Customer and shipping information are required' });
    }

    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = Math.round(subtotal * 0.18 * 100) / 100;
    const shipping = subtotal > 1000 ? 0 : 50;
    const total = subtotal + tax + shipping - discount;

    const orderNumber = 'SB' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 5).toUpperCase();

    const order = await Order.create({
      orderNumber,
      userId: user ? user.id : 'guest',
      customer,
      items,
      shippingAddress,
      paymentMethod: paymentMethod || 'cod',
      subtotal,
      tax,
      shipping,
      discount,
      total,
      status: 'confirmed',
      statusHistory: [{ status: 'confirmed', date: new Date().toISOString(), note: 'Order placed successfully' }]
    });

    // Clear user's cart in MongoDB after order placement
    if (user) {
      await Cart.findOneAndUpdate({ userId: user.id }, { items: [], updatedAt: new Date() });
    }

    res.status(201).json({
      message: 'Order placed successfully!',
      order: {
        id: order._id,
        orderNumber: order.orderNumber,
        total: order.total,
        status: order.status,
        createdAt: order.createdAt
      }
    });
  } catch (err) {
    console.error('Order error:', err);
    res.status(500).json({ message: 'Server error while placing order' });
  }
});

// GET /api/orders — Get user's order history
router.get('/', async (req, res) => {
  try {
    const user = getUser(req);
    if (!user) return res.status(401).json({ message: 'Authentication required' });
    const orders = await Order.find({ userId: user.id }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/orders/:orderNumber — Get single order by order number
router.get('/:orderNumber', async (req, res) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
