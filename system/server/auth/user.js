/**
 * AIOS Auth - User Info Routes
 */

const express = require('express');
const router = express.Router();
const authService = require('../services/auth');

// Get current user info
router.get('/me/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await authService.getUser(userId);
    const profile = await authService.getProfile(userId);

    res.json({
      success: true,
      user,
      profile: profile ? {
        id: profile.id,
        role: profile.role,
        driveName: profile.drive_name,
        homePath: profile.home_path,
        isAdmin: profile.role === 'admin',
        storageQuota: profile.storage_quota,
        storageUsed: profile.storage_used
      } : null,
      isFullyVerified: user.verified && user.phone_verified
    });

  } catch (error) {
    console.error('[Auth] Get user error:', error);
    res.status(400).json({ error: error.message });
  }
});

// Get user's profile
router.get('/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const profile = await authService.getProfile(userId);

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    res.json({
      success: true,
      profile: {
        id: profile.id,
        role: profile.role,
        driveName: profile.drive_name,
        homePath: profile.home_path,
        isAdmin: profile.role === 'admin',
        storageQuota: profile.storage_quota,
        storageUsed: profile.storage_used,
        isFirstProfile: profile.is_first_profile
      }
    });
  } catch (error) {
    console.error('[Auth] Get profile error:', error);
    res.status(400).json({ error: error.message });
  }
});

// Check verification status
router.get('/status/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const isVerified = await authService.isFullyVerified(userId);

    res.json({
      success: true,
      isFullyVerified: isVerified
    });

  } catch (error) {
    console.error('[Auth] Status error:', error);
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
