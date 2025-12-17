/**
 * AIOS Auth - Verification Routes (Phone & Email)
 */

const express = require('express');
const router = express.Router();
const authService = require('../services/auth');
const twilioService = require('../services/twilio');

// In-memory store for pre-registration verification codes
// Format: { phone: { code, expires, attempts } }
const pendingVerifications = new Map();

// ============================================
// PHONE VERIFICATION
// ============================================

// Send/resend verification code (works before registration)
router.post('/send-sms', async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    // Generate code
    const code = twilioService.generateVerificationCode();

    // Store in memory for pre-registration flow
    pendingVerifications.set(phone, {
      code,
      expires: Date.now() + 10 * 60 * 1000, // 10 minutes
      attempts: 0
    });

    // Send via Twilio
    const result = await twilioService.sendVerificationCode(phone, code);

    if (!result.success) {
      throw new Error(result.error || 'Failed to send SMS');
    }

    console.log(`[Auth] Verification code sent to ${phone}`);
    res.json({ success: true, message: 'Verification code sent' });

  } catch (error) {
    console.error('[Auth] Send SMS error:', error);
    res.status(400).json({ error: error.message });
  }
});

// Verify phone code (works before registration)
router.post('/check-sms', async (req, res) => {
  try {
    const { phone, code } = req.body;

    if (!phone || !code) {
      return res.status(400).json({ error: 'Phone and code are required' });
    }

    const pending = pendingVerifications.get(phone);

    if (!pending) {
      return res.status(400).json({ error: 'No verification code found. Please request a new code.' });
    }

    // Check expiration
    if (Date.now() > pending.expires) {
      pendingVerifications.delete(phone);
      return res.status(400).json({ error: 'Verification code expired. Please request a new code.' });
    }

    // Check attempts
    if (pending.attempts >= 3) {
      pendingVerifications.delete(phone);
      return res.status(400).json({ error: 'Too many attempts. Please request a new code.' });
    }

    // Check code
    if (pending.code !== code) {
      pending.attempts++;
      return res.status(400).json({ error: 'Invalid code. Please try again.' });
    }

    // Success - remove from pending
    pendingVerifications.delete(phone);

    console.log(`[Auth] Phone ${phone} verified successfully`);
    res.json({ success: true, verified: true });

  } catch (error) {
    console.error('[Auth] Check SMS error:', error);
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// EMAIL VERIFICATION
// ============================================

// Request email verification
router.post('/send-email', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    await authService.requestEmailVerification(email.toLowerCase());
    res.json({ success: true, message: 'Verification email sent' });

  } catch (error) {
    console.error('[Auth] Send email error:', error);
    res.status(400).json({ error: error.message });
  }
});

// Check email verification status
router.get('/check-email/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await authService.getUser(userId);

    res.json({
      success: true,
      verified: user.verified
    });

  } catch (error) {
    console.error('[Auth] Check email error:', error);
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
