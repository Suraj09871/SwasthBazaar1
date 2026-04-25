const express = require('express');
const { Newsletter } = require('../models/misc');

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return res.status(400).json({ message: 'Please enter a valid email address' });

    await Newsletter.create({ email: email.toLowerCase() });
    res.status(201).json({ message: 'Successfully subscribed to newsletter!' });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: 'This email is already subscribed' });
    console.error('Newsletter error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
