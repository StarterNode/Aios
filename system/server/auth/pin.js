/**
 * AIOS Auth - PIN Management Routes
 */

const express = require('express');
const router = express.Router();
const authService = require('../services/auth');

// Set or update lock PIN
router.post('/set', async (req, res) => {
  try {
    const { userId, pin } = req.body;

    if (!userId || !pin) {
      return res.status(400).json({ error: 'User ID and PIN are required' });
    }

    const result = await authService.setLockPin(userId, pin);
    res.json({ success: true, message: 'PIN set successfully' });

  } catch (error) {
    console.error('[Auth] Set PIN error:', error);
    res.status(400).json({ error: error.message });
  }
});

// Disable lock PIN
router.post('/disable', async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const result = await authService.disableLockPin(userId);
    res.json({ success: true, message: 'PIN disabled' });

  } catch (error) {
    console.error('[Auth] Disable PIN error:', error);
    res.status(400).json({ error: error.message });
  }
});

// Check if user has PIN enabled
router.get('/status/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await authService.hasLockPin(userId);

    res.json({
      success: true,
      enabled: result.enabled,
      hasPin: result.hasPin
    });

  } catch (error) {
    console.error('[Auth] PIN status error:', error);
    if (error.message === 'User not found') {
      return res.status(404).json({ error: 'User not found' });
    }
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
