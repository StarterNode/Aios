/**
 * AIOS Auth - Login Routes
 */

const express = require('express');
const router = express.Router();
const authService = require('../services/auth');

// Login user
router.post('/', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const result = await authService.login({
      email: email.toLowerCase(),
      password
    });

    res.json(result);

  } catch (error) {
    console.error('[Auth] Login error:', error);
    res.status(401).json({ error: error.message });
  }
});

module.exports = router;
