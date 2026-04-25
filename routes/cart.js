const express = require('express');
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

// GET /api/cart — Get user's cart
router.get('/', async (req, res) => {
  try {
    const user = getUser(req);
    if (!user) return res.json({ items: [] });
    const cart = await Cart.findOne({ userId: user.id });
    res.json({ items: cart ? cart.items : [] });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/cart/sync — Sync local cart with backend
router.post('/sync', async (req, res) => {
  try {
    const user = getUser(req);
    if (!user) return res.status(401).json({ message: 'Authentication required' });
    const { items } = req.body;
    const cart = await Cart.findOneAndUpdate(
      { userId: user.id },
      { items: items || [], updatedAt: new Date() },
      { upsert: true, new: true }
    );
    res.json({ message: 'Cart synced', items: cart.items });
  } catch (err) {
    console.error('Cart sync error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/cart — Clear cart
router.delete('/', async (req, res) => {
  try {
    const user = getUser(req);
    if (!user) return res.status(401).json({ message: 'Authentication required' });
    await Cart.findOneAndUpdate({ userId: user.id }, { items: [], updatedAt: new Date() });
    res.json({ message: 'Cart cleared' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
