/**
 * AIOS Terminal Service
 *
 * Provides PTY (pseudo-terminal) for native terminal in the OS.
 * Uses node-pty for real shell access.
 */

const pty = require('node-pty');
const path = require('path');
const os = require('os');

const AIOS_ROOT = path.resolve(__dirname, '../../..');

// Store active terminal sessions
const terminals = new Map();

/**
 * Get user's home directory based on role
 */
function getUserHome(user) {
  if (user.role === 'admin') {
    return path.join(AIOS_ROOT, 'aios', user.preferredName || user.name);
  } else {
    return path.join(AIOS_ROOT, 'aios', 'tenants', user.id);
  }
}

/**
 * Create a new terminal session
 */
function createTerminal(sessionId, user, options = {}) {
  // Determine shell
  const shell = process.env.SHELL || '/bin/bash';
  const userHome = getUserHome(user);

  // Default terminal size
  const cols = options.cols || 80;
  const rows = options.rows || 24;

  // Create PTY
  const ptyProcess = pty.spawn(shell, [], {
    name: 'xterm-256color',
    cols: cols,
    rows: rows,
    cwd: userHome,
    env: {
      ...process.env,
      HOME: userHome,
      USER: user.preferredName || user.name,
      TERM: 'xterm-256color'
    }
  });

  // Store terminal
  terminals.set(sessionId, {
    pty: ptyProcess,
    user: user,
    created: Date.now()
  });

  console.log(`[Terminal] Created session ${sessionId} for ${user.preferredName}`);

  return ptyProcess;
}

/**
 * Get existing terminal session
 */
function getTerminal(sessionId) {
  const session = terminals.get(sessionId);
  return session ? session.pty : null;
}

/**
 * Write to terminal
 */
function writeToTerminal(sessionId, data) {
  const pty = getTerminal(sessionId);
  if (pty) {
    pty.write(data);
    return true;
  }
  return false;
}

/**
 * Resize terminal
 */
function resizeTerminal(sessionId, cols, rows) {
  const pty = getTerminal(sessionId);
  if (pty) {
    pty.resize(cols, rows);
    return true;
  }
  return false;
}

/**
 * Kill terminal session
 */
function killTerminal(sessionId) {
  const session = terminals.get(sessionId);
  if (session) {
    session.pty.kill();
    terminals.delete(sessionId);
    console.log(`[Terminal] Killed session ${sessionId}`);
    return true;
  }
  return false;
}

/**
 * Get all active terminal sessions
 */
function listTerminals() {
  return Array.from(terminals.entries()).map(([id, session]) => ({
    id: id,
    user: session.user.preferredName,
    created: session.created
  }));
}

/**
 * Clean up old terminals (called periodically)
 */
function cleanup() {
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours
  const now = Date.now();

  for (const [id, session] of terminals.entries()) {
    if (now - session.created > maxAge) {
      killTerminal(id);
    }
  }
}

// Run cleanup every hour
setInterval(cleanup, 60 * 60 * 1000);

module.exports = {
  createTerminal,
  getTerminal,
  writeToTerminal,
  resizeTerminal,
  killTerminal,
  listTerminals
};
