/**
 * AIOS System
 *
 * The core operating system codebase.
 * Everything that runs AIOS lives here.
 *
 * Structure:
 * - /server    - Express API server
 * - /desktop   - UI frontend (auth, desktop, lock, settings)
 * - /electron  - Electron main process
 * - /recovery  - Recovery mode terminal
 * - config.js  - System configuration
 * - logger.js  - Centralized logging
 * - constants.js - System constants
 */

const config = require('./config');
const logger = require('./logger');
const constants = require('./constants');

module.exports = {
  config,
  logger,
  constants,

  // Quick access to common items
  createLogger: logger.createLogger,
  ROLES: constants.ROLES,
  COLLECTIONS: constants.COLLECTIONS
};
