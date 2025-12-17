/**
 * AIOS Auth Service
 * PocketBase authentication integration with multi-tenant support
 */

const PocketBase = require('pocketbase/cjs');
const fs = require('fs');
const path = require('path');

class AuthService {
  constructor() {
    this.pb = new PocketBase(process.env.POCKETBASE_URL || 'http://localhost:8090');
    this.aiosRoot = process.env.AIOS_ROOT || path.resolve(__dirname, '../..');
  }

  /**
   * Check if this is a first boot (no system config exists)
   */
  async isFirstBoot() {
    try {
      const configs = await this.pb.collection('system_config').getList(1, 1);
      return configs.totalItems === 0;
    } catch (error) {
      // Collection might not exist yet
      return true;
    }
  }

  /**
   * Get system configuration
   */
  async getSystemConfig() {
    try {
      const configs = await this.pb.collection('system_config').getList(1, 1);
      if (configs.totalItems > 0) {
        return configs.items[0];
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Create profile for user (admin or tenant)
   *
   * Path Structure:
   * - Admin (bare metal owner): /aios/{preferredName}/ - human readable, they own the machine
   * - Tenants (sandboxed users): /aios/tenants/{userId}/ - UUID for isolation & stability
   */
  async createProfile(userId, preferredName, isFirstBoot) {
    try {
      const role = isFirstBoot ? 'admin' : 'tenant';
      // Admin gets their name as drive_name, tenants don't need one
      const driveName = isFirstBoot ? preferredName : null;

      let homePath;
      if (isFirstBoot) {
        // Admin (bare metal owner) gets clean named folder: /aios/{preferredName}/
        // They own the machine, human-readable path makes sense
        homePath = `/aios/${preferredName}`;
      } else {
        // Tenants get UUID-based sandboxed path: /aios/tenants/{userId}/
        // UUIDs ensure stability if tenant changes name/email
        homePath = `/aios/tenants/${userId}`;
      }

      const profile = await this.pb.collection('profiles').create({
        user_id: userId,
        role: role,
        drive_name: driveName,
        home_path: homePath,
        storage_quota: isFirstBoot ? 0 : 10737418240, // 0 = unlimited for admin, 10GB for tenants
        storage_used: 0,
        is_first_profile: isFirstBoot
      });

      // If first boot, create system_config
      if (isFirstBoot) {
        await this.pb.collection('system_config').create({
          instance_name: 'AIOS ONE',
          admin_profile_id: profile.id,
          version: '1.3.0',
          initialized_at: new Date().toISOString()
        });
        console.log('[Auth] System initialized - Admin profile created');
      }

      // Create filesystem structure
      await this.createHomeDirectory(homePath);

      return profile;
    } catch (error) {
      console.error('[Auth] Create profile error:', error);
      throw error;
    }
  }

  /**
   * Create home directory structure
   */
  async createHomeDirectory(homePath) {
    try {
      const fullPath = path.join(this.aiosRoot, homePath);

      // Create main home directory
      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
        console.log('[Auth] Created home directory:', fullPath);
      }

      // Create standard subdirectories
      const subdirs = ['Documents', 'Downloads', 'Desktop', 'Pictures', 'Projects'];
      for (const dir of subdirs) {
        const subPath = path.join(fullPath, dir);
        if (!fs.existsSync(subPath)) {
          fs.mkdirSync(subPath, { recursive: true });
        }
      }

      return { success: true, path: fullPath };
    } catch (error) {
      console.error('[Auth] Create home directory error:', error);
      // Don't fail registration if directory creation fails
      return { success: false, error: error.message };
    }
  }

  /**
   * Get user's profile
   */
  async getProfile(userId) {
    try {
      const profiles = await this.pb.collection('profiles').getList(1, 1, {
        filter: `user_id="${userId}"`
      });
      if (profiles.totalItems > 0) {
        return profiles.items[0];
      }
      return null;
    } catch (error) {
      console.error('[Auth] Get profile error:', error);
      return null;
    }
  }

  /**
   * Register a new user
   */
  async register({ name, preferredName, email, phone, password, phoneVerified }) {
    try {
      // Check if email already exists
      try {
        const existing = await this.pb.collection('users').getFirstListItem(`email="${email}"`);
        if (existing) {
          throw new Error('Email already registered');
        }
      } catch (e) {
        // 404 means email doesn't exist - that's good
        if (e.status !== 404) {
          throw e;
        }
      }

      // Check if phone already exists
      try {
        const existingPhone = await this.pb.collection('users').getFirstListItem(`phone="${phone}"`);
        if (existingPhone) {
          throw new Error('Phone number already registered');
        }
      } catch (e) {
        if (e.status !== 404) {
          throw e;
        }
      }

      // Create user in PocketBase
      const userData = {
        email,
        password,
        passwordConfirm: password,
        name,
        username: email.split('@')[0] + '_' + Date.now(),
        phone,
        phone_verified: phoneVerified || false,
        phone_verification_code: '',
        phone_verification_expires: null,
        phone_verification_attempts: 0,
        onboarding_completed: false,
        // Custom fields
        preferredName
      };

      const user = await this.pb.collection('users').create(userData);

      // Check if first boot to determine role
      const isFirstBoot = await this.isFirstBoot();

      // Create profile (admin or tenant)
      const profile = await this.createProfile(user.id, preferredName, isFirstBoot);

      // Authenticate to get token
      const authData = await this.pb.collection('users').authWithPassword(email, password);

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          preferredName: preferredName,
          phone: user.phone,
          verified: user.verified,
          phone_verified: phoneVerified || false
        },
        profile: {
          id: profile.id,
          role: profile.role,
          driveName: profile.drive_name,
          homePath: profile.home_path,
          isAdmin: profile.role === 'admin'
        },
        token: authData.token
      };

    } catch (error) {
      console.error('[Auth] Registration error:', error);
      throw new Error(error.message || 'Registration failed');
    }
  }

  /**
   * Login user
   */
  async login({ email, password }) {
    try {
      const authData = await this.pb.collection('users').authWithPassword(email, password);

      // Get user's profile
      const profile = await this.getProfile(authData.record.id);

      return {
        success: true,
        user: {
          id: authData.record.id,
          email: authData.record.email,
          name: authData.record.name,
          preferredName: authData.record.preferredName || authData.record.name,
          phone: authData.record.phone,
          verified: authData.record.verified,
          phone_verified: authData.record.phone_verified
        },
        profile: profile ? {
          id: profile.id,
          role: profile.role,
          driveName: profile.drive_name,
          homePath: profile.home_path,
          isAdmin: profile.role === 'admin'
        } : null,
        token: authData.token
      };

    } catch (error) {
      console.error('[Auth] Login error:', error);
      throw new Error('Invalid email or password');
    }
  }

  /**
   * Get user by ID
   */
  async getUser(userId) {
    try {
      const user = await this.pb.collection('users').getOne(userId);
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        preferredName: user.preferredName || user.name,
        phone: user.phone,
        verified: user.verified,
        phone_verified: user.phone_verified
      };
    } catch (error) {
      console.error('[Auth] Get user error:', error);
      throw new Error('User not found');
    }
  }

  /**
   * Store phone verification code
   */
  async storeVerificationCode(userId, code) {
    try {
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      await this.pb.collection('users').update(userId, {
        phone_verification_code: code,
        phone_verification_expires: expiresAt.toISOString(),
        phone_verification_attempts: 0
      });

      return { success: true };
    } catch (error) {
      console.error('[Auth] Store code error:', error);
      throw new Error('Failed to store verification code');
    }
  }

  /**
   * Verify phone code
   */
  async verifyPhoneCode(userId, code) {
    try {
      const user = await this.pb.collection('users').getOne(userId);

      // Check attempts
      if (user.phone_verification_attempts >= 3) {
        throw new Error('Too many attempts. Please request a new code.');
      }

      // Check expiration
      const expires = new Date(user.phone_verification_expires);
      if (Date.now() > expires.getTime()) {
        throw new Error('Code expired. Please request a new code.');
      }

      // Check code
      if (user.phone_verification_code !== code) {
        // Increment attempts
        await this.pb.collection('users').update(userId, {
          phone_verification_attempts: user.phone_verification_attempts + 1
        });
        throw new Error('Invalid code');
      }

      // Mark phone as verified
      await this.pb.collection('users').update(userId, {
        phone_verified: true,
        phone_verification_code: '',
        phone_verification_attempts: 0
      });

      return { success: true, verified: true };

    } catch (error) {
      console.error('[Auth] Verify code error:', error);
      throw error;
    }
  }

  /**
   * Mark email as verified
   */
  async markEmailVerified(userId) {
    try {
      await this.pb.collection('users').update(userId, {
        verified: true
      });
      return { success: true };
    } catch (error) {
      console.error('[Auth] Mark email verified error:', error);
      throw new Error('Failed to verify email');
    }
  }

  /**
   * Request email verification (uses PocketBase built-in)
   */
  async requestEmailVerification(email) {
    try {
      await this.pb.collection('users').requestVerification(email);
      return { success: true };
    } catch (error) {
      console.error('[Auth] Request email verification error:', error);
      throw new Error('Failed to send verification email');
    }
  }

  /**
   * Check if user is fully verified
   */
  async isFullyVerified(userId) {
    try {
      const user = await this.pb.collection('users').getOne(userId);
      return user.verified && user.phone_verified;
    } catch (error) {
      return false;
    }
  }

  /**
   * Verify password ONLY for lock screen unlock
   * Does NOT accept PIN - strict separation of concerns
   */
  async verifyPassword(userId, password) {
    try {
      // Get user's email first
      let user;
      try {
        user = await this.pb.collection('users').getOne(userId);
      } catch (error) {
        if (error.status === 404) {
          return { valid: false, error: 'User not found' };
        }
        throw error;
      }

      // Try to authenticate with the password
      // This validates the password against PocketBase's hashed password
      await this.pb.collection('users').authWithPassword(user.email, password);

      console.log('[Auth] Password verification successful for user:', userId);
      return { valid: true };
    } catch (error) {
      console.error('[Auth] Password verification failed:', error.message);
      return { valid: false, error: 'Incorrect password' };
    }
  }

  /**
   * Verify PIN ONLY for lock screen unlock
   * Does NOT fall back to password - strict separation of concerns
   */
  async verifyPin(userId, pin) {
    try {
      // First check if user exists
      let user;
      try {
        user = await this.pb.collection('users').getOne(userId);
      } catch (error) {
        if (error.status === 404) {
          return { valid: false, error: 'User not found' };
        }
        throw error;
      }

      // Check if PIN is enabled
      if (!user.lock_pin_enabled || !user.lock_pin) {
        return { valid: false, error: 'PIN not enabled for this user' };
      }

      // Verify PIN (simple comparison - should be hashed in production)
      if (pin === user.lock_pin) {
        console.log('[Auth] PIN verification successful for user:', userId);
        return { valid: true };
      }

      console.log('[Auth] PIN verification failed - invalid PIN');
      return { valid: false, error: 'Incorrect PIN' };

    } catch (error) {
      console.error('[Auth] Verify PIN error:', error.message);
      return { valid: false, error: error.message };
    }
  }

  /**
   * Verify unlock credential (PIN or password) for lock screen
   * DEPRECATED: Use verifyPin() or verifyPassword() instead for separation of concerns
   * Kept for backwards compatibility
   */
  async verifyUnlock(userId, credential) {
    try {
      // First check if user exists
      let user;
      try {
        user = await this.pb.collection('users').getOne(userId);
      } catch (error) {
        if (error.status === 404) {
          return { valid: false, error: 'User not found' };
        }
        throw error;
      }

      // Check if PIN is enabled and matches
      if (user.lock_pin_enabled && user.lock_pin) {
        // Simple comparison for PIN (should be hashed in production)
        // For now, compare directly since we're storing plaintext
        if (credential === user.lock_pin) {
          console.log('[Auth] Unlock via PIN successful');
          return { valid: true, method: 'pin' };
        }
      }

      // Fall back to password verification
      try {
        await this.pb.collection('users').authWithPassword(user.email, credential);
        console.log('[Auth] Unlock via password successful');
        return { valid: true, method: 'password' };
      } catch (passwordError) {
        // Password didn't match
        console.log('[Auth] Unlock failed - invalid credential');
        return { valid: false, error: 'Invalid PIN or password' };
      }

    } catch (error) {
      console.error('[Auth] Verify unlock error:', error.message);
      return { valid: false, error: error.message };
    }
  }

  /**
   * Set or update lock PIN
   */
  async setLockPin(userId, pin) {
    try {
      // Validate PIN format (4-6 digits)
      if (!/^\d{4,6}$/.test(pin)) {
        throw new Error('PIN must be 4-6 digits');
      }

      await this.pb.collection('users').update(userId, {
        lock_pin: pin,
        lock_pin_enabled: true
      });

      console.log('[Auth] Lock PIN set for user:', userId);
      return { success: true };
    } catch (error) {
      console.error('[Auth] Set lock PIN error:', error.message);
      throw error;
    }
  }

  /**
   * Disable lock PIN
   */
  async disableLockPin(userId) {
    try {
      await this.pb.collection('users').update(userId, {
        lock_pin: '',
        lock_pin_enabled: false
      });

      console.log('[Auth] Lock PIN disabled for user:', userId);
      return { success: true };
    } catch (error) {
      console.error('[Auth] Disable lock PIN error:', error.message);
      throw error;
    }
  }

  /**
   * Check if user has PIN enabled
   */
  async hasLockPin(userId) {
    try {
      const user = await this.pb.collection('users').getOne(userId);
      return {
        enabled: user.lock_pin_enabled || false,
        hasPin: !!user.lock_pin
      };
    } catch (error) {
      console.error('[Auth] Check lock PIN error:', error.message);
      // If user not found, throw so the route can handle it
      if (error.status === 404) {
        throw new Error('User not found');
      }
      return { enabled: false, hasPin: false };
    }
  }
}

module.exports = new AuthService();
