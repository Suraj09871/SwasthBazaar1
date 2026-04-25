require('dotenv').config();
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const mongoose = require('mongoose');
const serverless = require('serverless-http');

let isConnected = false;

async function connectDB() {
  if (isConnected) return;
  await mongoose.connect(process.env.MONGODB_URI);
  isConnected = true;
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

const handler = serverless(app);

module.exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  await connectDB();
  return handler(event, context);
};
