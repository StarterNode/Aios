/**
 * AIOS System - Constants
 *
 * System-wide constants used across the codebase.
 */

module.exports = {
  // User Roles
  ROLES: {
    ADMIN: 'admin',
    TENANT: 'tenant'
  },

  // File System Paths
  // Admin gets human-readable name, tenants get UUIDs for stability
  PATHS: {
    // Admin (bare metal owner): /aios/{preferredName}/
    // Tenants (sandboxed users): /aios/tenants/{userId}/
    AIOS_ROOT: '/aios',
    TENANTS_FOLDER: '/aios/tenants',

    // Standard user directories
    USER_DIRS: ['Documents', 'Downloads', 'Desktop', 'Pictures', 'Projects']
  },

  // Session
  SESSION: {
    TOKEN_EXPIRY: 7 * 24 * 60 * 60 * 1000, // 7 days
    VERIFICATION_CODE_EXPIRY: 10 * 60 * 1000, // 10 minutes
    MAX_VERIFICATION_ATTEMPTS: 3
  },

  // Validation
  VALIDATION: {
    MIN_PASSWORD_LENGTH: 8,
    MIN_PIN_LENGTH: 4,
    MAX_PIN_LENGTH: 6,
    PHONE_REGEX: /^\+?[1-9]\d{1,14}$/
  },

  // Storage
  STORAGE: {
    DEFAULT_QUOTA: 10 * 1024 * 1024 * 1024, // 10GB
    ADMIN_QUOTA: 100 * 1024 * 1024 * 1024 // 100GB
  },

  // Boot
  BOOT: {
    MIN_SPLASH_TIME: 3000, // 3 seconds
    AUTH_TIMEOUT: 5000 // 5 seconds
  },

  // UI
  UI: {
    TRANSITION_FAST: 150,
    TRANSITION_BASE: 200,
    TRANSITION_SLOW: 300
  },

  // Collections (PocketBase)
  COLLECTIONS: {
    USERS: 'users',
    PROFILES: 'profiles',
    SYSTEM_CONFIG: 'system_config'
  }
};
