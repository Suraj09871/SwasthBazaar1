const express = require('express');
const { Contact } = require('../models/misc');

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { name, email, phone, subject, message, type } = req.body;
    if (!name || !email) return res.status(400).json({ message: 'Name and email are required' });

    await Contact.create({ name, email, phone, subject, message, type: type || 'contact' });
    res.status(201).json({ message: 'Message sent successfully! We\'ll get back to you soon.' });
  } catch (err) {
    console.error('Contact error:', err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
});

module.exports = router;
