require('dotenv').config();
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const mongoose = require('mongoose');
const serverless = require('serverless-http');

let isConnecting = false;

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return;
  }
  if (isConnecting) {
    return;
  }
  if (!process.env.MONGODB_URI) {
    console.warn('⚠️ MONGODB_URI environment variable is not set');
    return;
  }
  try {
    isConnecting = true;
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log('✅ Connected to MongoDB');
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
  } finally {
    isConnecting = false;
  }
}

const passport = require('../../middleware/passport');

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serverless: use default memory store (sessions are transient anyway)
app.use(session({
  secret: process.env.SESSION_SECRET || 'swasthbazaar_session',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

app.use(passport.initialize());
app.use(passport.session());

// Routes
app.use('/api/auth', require('../../routes/auth'));
app.use('/api/products', require('../../routes/products'));
app.use('/api/cart', require('../../routes/cart'));
app.use('/api/orders', require('../../routes/orders'));
app.use('/api/newsletter', require('../../routes/newsletter'));
app.use('/api/contact', require('../../routes/contact'));
app.use('/api/admin', require('../../routes/admin'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});

// Global error handling
app.use((err, req, res, next) => {
  console.error('API Error:', err.message || err);
  if (req.originalUrl && req.originalUrl.includes('/api/auth/google')) {
    return res.redirect('/login.html?error=google_failed&reason=' + encodeURIComponent(err.message || 'auth_error'));
  }
  res.status(500).json({
    message: err.message || 'Internal server error'
  });
});

const handler = serverless(app);

module.exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  try {
    await connectDB();
  } catch (err) {
    console.error('Database connection error in handler:', err.message);
  }
  return handler(event, context);
};
