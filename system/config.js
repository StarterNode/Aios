/**
 * AIOS System - Configuration Management
 *
 * Centralized configuration for the entire system.
 * Loads from environment variables and config files.
 */

const path = require('path');
const fs = require('fs');

// Resolve AIOS root directory
const AIOS_ROOT = process.env.AIOS_ROOT || path.resolve(__dirname, '..');

const config = {
  // Paths
  root: AIOS_ROOT,
  paths: {
    server: path.join(AIOS_ROOT, 'server'),
    desktop: path.join(AIOS_ROOT, 'desktop'),
    assets: path.join(AIOS_ROOT, 'assets'),
    pocketbase: path.join(AIOS_ROOT, 'pocketbase'),
    system: path.join(AIOS_ROOT, 'system'),
    apps: path.join(AIOS_ROOT, 'apps'),
    config: path.join(AIOS_ROOT, 'config')
  },

  // Server
  server: {
    port: parseInt(process.env.PORT) || 8080,
    host: process.env.HOST || 'localhost'
  },

  // PocketBase
  pocketbase: {
    url: process.env.POCKETBASE_URL || 'http://localhost:8090',
    adminEmail: process.env.POCKETBASE_ADMIN_EMAIL,
    adminPassword: process.env.POCKETBASE_ADMIN_PASSWORD
  },

  // Twilio
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    authToken: process.env.TWILIO_AUTH_TOKEN,
    phoneNumber: process.env.TWILIO_PHONE_NUMBER
  },

  // Mode
  mode: process.env.AIOS_MODE || 'development',
  isDevelopment: (process.env.AIOS_MODE || 'development') === 'development',
  isProduction: process.env.AIOS_MODE === 'production',

  // Load from config file if exists
  loadFromFile(configPath) {
    if (fs.existsSync(configPath)) {
      const content = fs.readFileSync(configPath, 'utf-8');
      content.split('\n').forEach(line => {
        line = line.trim();
        if (line && !line.startsWith('#')) {
          const [key, ...valueParts] = line.split('=');
          if (key && valueParts.length > 0) {
            process.env[key.trim()] = valueParts.join('=').trim();
          }
        }
      });
    }
  }
};

module.exports = config;
