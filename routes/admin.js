const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

const router = express.Router();

// Admin JWT helper
const signAdminToken = (admin) => jwt.sign(
  { id: 'admin', email: admin.email, role: 'admin' },
  process.env.JWT_SECRET,
  { expiresIn: '12h' }
);

// Middleware: Verify admin token
const requireAdmin = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Admin authentication required' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired admin token' });
  }
};

// POST /api/admin/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@swasthbazaar.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

  if (email === adminEmail && password === adminPassword) {
    const token = signAdminToken({ email: adminEmail });
    return res.json({
      message: 'Admin login successful',
      token,
      admin: { email: adminEmail, role: 'admin' }
    });
  }

  return res.status(401).json({ message: 'Invalid admin credentials' });
});

// GET /api/admin/verify — verify admin token
router.get('/verify', requireAdmin, (req, res) => {
  res.json({ valid: true, admin: req.admin });
});

// GET /api/admin/dashboard — Dashboard statistics
router.get('/dashboard', requireAdmin, async (req, res) => {
  try {
    const [totalUsers, totalProducts, totalOrders, recentUsers, recentOrders] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      User.find().sort({ createdAt: -1 }).limit(5).select('-password'),
      Order.find().sort({ createdAt: -1 }).limit(5)
    ]);

    // Calculate revenue
    const orders = await Order.find();
    const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    // Users by provider
    const emailUsers = await User.countDocuments({ provider: 'email' });
    const googleUsers = await User.countDocuments({ provider: 'google' });

    // Orders by status
    const pendingOrders = await Order.countDocuments({ status: 'pending' });
    const completedOrders = await Order.countDocuments({ status: { $in: ['delivered', 'completed'] } });

    res.json({
      stats: {
        totalUsers,
        totalProducts,
        totalOrders,
        totalRevenue,
        emailUsers,
        googleUsers,
        pendingOrders,
        completedOrders
      },
      recentUsers: recentUsers.map(u => ({
        id: u._id,
        name: `${u.firstName} ${u.lastName}`,
        email: u.email,
        provider: u.provider,
        createdAt: u.createdAt
      })),
      recentOrders
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ message: 'Failed to load dashboard' });
  }
});

// GET /api/admin/users — List all users
router.get('/users', requireAdmin, async (req, res) => {
  try {
    const { search, provider, page = 1, limit = 20 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (provider && provider !== 'all') {
      query.provider = provider;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [users, total] = await Promise.all([
      User.find(query).select('-password').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(query)
    ]);

    res.json({
      users: users.map(u => ({
        id: u._id,
        firstName: u.firstName,
        lastName: u.lastName,
        name: `${u.firstName} ${u.lastName}`,
        email: u.email,
        phone: u.phone || '',
        provider: u.provider,
        dob: u.dob || '',
        gender: u.gender || '',
        createdAt: u.createdAt,
        updatedAt: u.updatedAt
      })),
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit))
    });
  } catch (err) {
    console.error('Users list error:', err);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});

// GET /api/admin/users/:id — Get single user
router.get('/users/:id', requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const orders = await Order.find({ userId: user._id }).sort({ createdAt: -1 });

    res.json({
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        phone: user.phone,
        dob: user.dob,
        gender: user.gender,
        provider: user.provider,
        addresses: user.addresses,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      },
      orders
    });
  } catch (err) {
    console.error('User detail error:', err);
    res.status(500).json({ message: 'Failed to fetch user details' });
  }
});

// DELETE /api/admin/users/:id — Delete a user
router.delete('/users/:id', requireAdmin, async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: `User ${user.email} deleted successfully` });
  } catch (err) {
    console.error('User delete error:', err);
    res.status(500).json({ message: 'Failed to delete user' });
  }
});

// GET /api/admin/products — List all products
router.get('/products', requireAdmin, async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json({ products });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch products' });
  }
});

// DELETE /api/admin/products/:id — Delete a product
router.delete('/products/:id', requireAdmin, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: `Product "${product.name}" deleted successfully` });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete product' });
  }
});

// GET /api/admin/orders — List all orders
router.get('/orders', requireAdmin, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
});

// PUT /api/admin/orders/:id/status — Update order status
router.put('/orders/:id/status', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json({ message: 'Order status updated', order });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update order' });
  }
});

module.exports = router;
