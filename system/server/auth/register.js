/**
 * AIOS Auth - Registration Routes
 */

const express = require('express');
const router = express.Router();
const authService = require('../services/auth');
const twilioService = require('../services/twilio');

// Register new user
router.post('/', async (req, res) => {
  try {
    const { name, preferredName, email, phone, password, phoneVerified } = req.body;

    // Validate required fields (phone is optional for admin setup)
    if (!name || !preferredName || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // Register user
    const result = await authService.register({
      name,
      preferredName,
      email: email.toLowerCase(),
      phone,
      password,
      phoneVerified: phoneVerified || false
    });

    // Only send verification SMS if phone was provided and wasn't already verified
    if (phone && !phoneVerified) {
      const code = twilioService.generateVerificationCode();
      await authService.storeVerificationCode(result.user.id, code);
      await twilioService.sendVerificationCode(phone, code);
    }

    res.json(result);

  } catch (error) {
    console.error('[Auth] Register error:', error);
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
