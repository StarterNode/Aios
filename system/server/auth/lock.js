/**
 * AIOS Auth - Lock Screen Verification Routes
 */

const express = require('express');
const router = express.Router();
const authService = require('../services/auth');

// ============================================
// LOCK SCREEN - VERIFY PIN (PIN ONLY)
// ============================================

router.post('/verify-pin', async (req, res) => {
  try {
    const { userId, pin } = req.body;

    if (!userId || !pin) {
      return res.status(400).json({ error: 'User ID and PIN are required', valid: false });
    }

    // Validate PIN format
    if (!/^\d{4,6}$/.test(pin)) {
      return res.status(400).json({ error: 'PIN must be 4-6 digits', valid: false });
    }

    const result = await authService.verifyPin(userId, pin);

    if (result.error === 'User not found') {
      return res.status(404).json({ error: 'User not found', valid: false });
    }

    res.json({
      success: result.valid,
      valid: result.valid,
      error: result.error || null
    });

  } catch (error) {
    console.error('[Auth] Verify PIN error:', error);
    res.status(400).json({ error: error.message, valid: false });
  }
});

// ============================================
// LOCK SCREEN - VERIFY PASSWORD (Password ONLY)
// ============================================

router.post('/verify-password', async (req, res) => {
  try {
    const { userId, password } = req.body;

    if (!userId || !password) {
      return res.status(400).json({ error: 'User ID and password are required', valid: false });
    }

    const result = await authService.verifyPassword(userId, password);

    if (result.error === 'User not found') {
      return res.status(404).json({ error: 'User not found', valid: false });
    }

    res.json({
      success: true,
      valid: result.valid
    });

  } catch (error) {
    console.error('[Auth] Verify password error:', error);
    res.status(400).json({ error: error.message, valid: false });
  }
});

// ============================================
// LOCK SCREEN - VERIFY UNLOCK (PIN or Password)
// ============================================

router.post('/verify-unlock', async (req, res) => {
  try {
    const { userId, credential } = req.body;

    if (!userId || !credential) {
      return res.status(400).json({ error: 'User ID and credential are required', valid: false });
    }

    const result = await authService.verifyUnlock(userId, credential);

    if (result.error === 'User not found') {
      return res.status(404).json({ error: 'User not found', valid: false });
    }

    res.json({
      success: result.valid,
      valid: result.valid,
      method: result.method || null,
      error: result.error || null
    });

  } catch (error) {
    console.error('[Auth] Verify unlock error:', error);
    res.status(400).json({ error: error.message, valid: false });
  }
});

module.exports = router;
