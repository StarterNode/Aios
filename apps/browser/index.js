/**
 * AOS Browser App
 * Launches Brave with shared profile for AVP session sharing
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Shared profile - same one AVP will use
const BROWSER_PROFILE = path.join(__dirname, '../../runtime/browser-profile');

// Ensure profile directory exists
if (!fs.existsSync(BROWSER_PROFILE)) {
  fs.mkdirSync(BROWSER_PROFILE, { recursive: true });
}

class BrowserApp {
  constructor() {
    this.process = null;
    this.isRunning = false;
  }

  /**
   * Launch Brave browser with shared profile
   */
  launch(url = 'https://google.com') {
    if (this.isRunning) {
      console.log('[AOS Browser] Already running');
      return { success: false, message: 'Browser already running' };
    }

    console.log('[AOS Browser] Launching Brave...');
    console.log('[AOS Browser] Profile:', BROWSER_PROFILE);

    this.process = spawn('/usr/bin/brave-browser', [
      `--user-data-dir=${BROWSER_PROFILE}`,
      '--no-first-run',
      '--disable-default-apps',
      '--remote-debugging-port=9222',  // Allow AVP to connect
      url
    ], {
      detached: true,
      stdio: 'pipe'  // Capture output for debugging
    });

    this.process.stderr.on('data', (data) => {
      console.log('[AOS Browser stderr]', data.toString());
    });

    this.process.on('error', (err) => {
      console.error('[AOS Browser] Failed to start:', err);
      this.isRunning = false;
    });

    this.process.on('close', (code) => {
      console.log('[AOS Browser] Closed with code:', code);
      this.isRunning = false;
      this.process = null;
    });

    this.process.unref();
    this.isRunning = true;

    return { success: true, message: 'Browser launched', pid: this.process.pid };
  }

  /**
   * Close browser
   */
  close() {
    if (this.process) {
      this.process.kill();
      this.isRunning = false;
      this.process = null;
      return { success: true, message: 'Browser closed' };
    }
    return { success: false, message: 'Browser not running' };
  }

  /**
   * Get status
   */
  status() {
    return {
      running: this.isRunning,
      pid: this.process?.pid || null,
      profile: BROWSER_PROFILE
    };
  }
}

module.exports = BrowserApp;

// If run directly, launch browser
if (require.main === module) {
  const browser = new BrowserApp();
  const result = browser.launch(process.argv[2] || 'https://google.com');
  console.log(result);
}
