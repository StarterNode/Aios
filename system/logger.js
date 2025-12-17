/**
 * AIOS System - Logger
 *
 * Centralized logging for the entire system.
 * Provides consistent log formatting with prefixes.
 */

const LOG_LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3
};

const currentLevel = LOG_LEVELS[process.env.LOG_LEVEL || 'info'];

function formatMessage(prefix, message, ...args) {
  const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
  return [`[${timestamp}] [${prefix}]`, message, ...args];
}

function createLogger(prefix) {
  return {
    debug(message, ...args) {
      if (currentLevel <= LOG_LEVELS.debug) {
        console.debug(...formatMessage(prefix, message, ...args));
      }
    },

    info(message, ...args) {
      if (currentLevel <= LOG_LEVELS.info) {
        console.log(...formatMessage(prefix, message, ...args));
      }
    },

    warn(message, ...args) {
      if (currentLevel <= LOG_LEVELS.warn) {
        console.warn(...formatMessage(prefix, message, ...args));
      }
    },

    error(message, ...args) {
      if (currentLevel <= LOG_LEVELS.error) {
        console.error(...formatMessage(prefix, message, ...args));
      }
    },

    // Create a child logger with extended prefix
    child(childPrefix) {
      return createLogger(`${prefix}:${childPrefix}`);
    }
  };
}

// Pre-built loggers for common modules
module.exports = {
  createLogger,
  kernel: createLogger('Kernel'),
  auth: createLogger('Auth'),
  server: createLogger('Server'),
  pocketbase: createLogger('PocketBase'),
  system: createLogger('System')
};
