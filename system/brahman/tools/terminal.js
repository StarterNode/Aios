/**
 * Brahman Terminal Tools
 *
 * Terminal control using tmux sessions.
 * Allows AI to read output and send commands.
 */

const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

// Default tmux session name
const DEFAULT_SESSION = process.env.AIOS_TMUX_SESSION || 'aios';

class TerminalBridge {
  constructor(sessionName = DEFAULT_SESSION) {
    this.sessionName = sessionName;
    this.connected = false;
  }

  /**
   * Check if tmux session exists
   */
  async connect() {
    try {
      await execAsync(`tmux has-session -t ${this.sessionName} 2>/dev/null`);
      this.connected = true;
      return true;
    } catch (err) {
      this.connected = false;
      return false;
    }
  }

  /**
   * Create tmux session if it doesn't exist
   */
  async ensureSession() {
    const exists = await this.connect();
    if (!exists) {
      try {
        await execAsync(`tmux new-session -d -s ${this.sessionName}`);
        this.connected = true;
        return true;
      } catch (err) {
        throw new Error(`Failed to create tmux session: ${err.message}`);
      }
    }
    return true;
  }

  /**
   * Get terminal output using tmux capture-pane
   * @param {number} lines - Number of lines to capture (default 50)
   */
  async getOutput(lines = 50) {
    try {
      const { stdout } = await execAsync(
        `tmux capture-pane -t ${this.sessionName} -p -S -${lines}`,
        { maxBuffer: 1024 * 1024 }
      );
      return {
        output: stdout,
        lines: lines,
        sessionName: this.sessionName
      };
    } catch (err) {
      if (err.message.includes('no server running') || err.message.includes("can't find session")) {
        this.connected = false;
        throw new Error(`tmux session '${this.sessionName}' not found`);
      }
      throw err;
    }
  }

  /**
   * Send input to terminal using tmux send-keys
   * @param {string} input - Text to send
   * @param {boolean} pressEnter - Whether to press Enter after (default true)
   */
  async sendInput(input, pressEnter = true) {
    try {
      // Escape special characters for tmux
      const escaped = input
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"')
        .replace(/\$/g, '\\$')
        .replace(/`/g, '\\`');

      if (pressEnter) {
        await execAsync(`tmux send-keys -t ${this.sessionName} "${escaped}" Enter`);
      } else {
        await execAsync(`tmux send-keys -t ${this.sessionName} "${escaped}"`);
      }

      return {
        sent: input,
        pressEnter: pressEnter,
        success: true
      };
    } catch (err) {
      if (err.message.includes('no server running') || err.message.includes("can't find session")) {
        this.connected = false;
        throw new Error(`tmux session '${this.sessionName}' not found`);
      }
      throw err;
    }
  }

  /**
   * Send special key (like Ctrl+C, Escape, etc.)
   * @param {string} key - Key to send (e.g., 'C-c' for Ctrl+C, 'Escape', 'Enter')
   */
  async sendKey(key) {
    try {
      await execAsync(`tmux send-keys -t ${this.sessionName} ${key}`);
      return {
        key: key,
        success: true
      };
    } catch (err) {
      throw err;
    }
  }

  /**
   * Clear the terminal (sends Ctrl+L)
   */
  async clear() {
    return this.sendKey('C-l');
  }

  /**
   * Send interrupt (Ctrl+C)
   */
  async interrupt() {
    return this.sendKey('C-c');
  }

  /**
   * Get tmux pane dimensions
   */
  async getDimensions() {
    try {
      const { stdout } = await execAsync(
        `tmux display-message -t ${this.sessionName} -p '#{pane_width}x#{pane_height}'`
      );
      const [width, height] = stdout.trim().split('x').map(Number);
      return { width, height };
    } catch {
      return { width: 80, height: 24 };
    }
  }

  /**
   * Get session status
   */
  async getStatus() {
    const connected = await this.connect();
    const dimensions = connected ? await this.getDimensions() : null;

    return {
      connected,
      sessionName: this.sessionName,
      dimensions,
      type: 'tmux'
    };
  }
}

/**
 * Execute command directly (not via tmux)
 * Use with caution - prefer tmux for interactive sessions
 */
async function execCommand(command, options = {}) {
  const {
    cwd = process.env.HOME || '/home/aios',
    timeout = 30000,
    maxBuffer = 1024 * 1024
  } = options;

  // Block dangerous patterns
  const dangerousPatterns = [
    /rm\s+(-rf?|--recursive)\s+\//i, // rm -rf /
    />\s*\/dev/i,
    /mkfs/i,
    /dd\s+.*of=\/dev/i,
    /:(){ :|:& };:/,  // Fork bomb
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(command)) {
      throw new Error('Command blocked: potentially dangerous operation');
    }
  }

  try {
    const { stdout, stderr } = await execAsync(command, {
      cwd,
      timeout,
      maxBuffer
    });

    return {
      command,
      stdout: stdout.trim(),
      stderr: stderr.trim(),
      success: true
    };
  } catch (error) {
    return {
      command,
      stdout: error.stdout?.trim() || '',
      stderr: error.stderr?.trim() || error.message,
      success: false,
      exitCode: error.code
    };
  }
}

// Export singleton instance and direct exec
const terminalBridge = new TerminalBridge();

module.exports = {
  TerminalBridge,
  terminalBridge,
  execCommand,
  DEFAULT_SESSION
};
