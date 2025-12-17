/**
 * AIOS Auth - System Info Routes
 */

const express = require('express');
const router = express.Router();
const authService = require('../services/auth');

// Check if first boot (no admin exists)
router.get('/first-boot', async (req, res) => {
  try {
    const isFirstBoot = await authService.isFirstBoot();
    res.json({ success: true, isFirstBoot });
  } catch (error) {
    console.error('[Auth] First boot check error:', error);
    res.json({ success: true, isFirstBoot: true }); // Default to first boot if error
  }
});

// Get system configuration
router.get('/config', async (req, res) => {
  try {
    const config = await authService.getSystemConfig();
    if (!config) {
      return res.json({ success: true, initialized: false });
    }
    res.json({
      success: true,
      initialized: true,
      config: {
        instanceName: config.instance_name,
        version: config.version,
        initializedAt: config.initialized_at
      }
    });
  } catch (error) {
    console.error('[Auth] Get system config error:', error);
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
