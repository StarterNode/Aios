/**
 * AIOS - Electron Main Process
 * by StarterNode
 *
 * Agentic Operating System
 */

const { app, BrowserWindow, BrowserView, ipcMain, session } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

// Simple file-based session storage (electron-store v8+ is ESM only)
const fs = require('fs');
const sessionPath = path.join(app.getPath('userData'), 'aios-session.json');

const store = {
  data: {},
  load() {
    try {
      if (fs.existsSync(sessionPath)) {
        this.data = JSON.parse(fs.readFileSync(sessionPath, 'utf8'));
      }
    } catch (e) {
      this.data = {};
    }
  },
  save() {
    try {
      fs.writeFileSync(sessionPath, JSON.stringify(this.data, null, 2));
    } catch (e) {
      console.error('[AIOS] Failed to save session:', e);
    }
  },
  get(key) {
    return this.data[key] ?? null;
  },
  set(key, value) {
    this.data[key] = value;
    this.save();
  },
  clear() {
    this.data = {};
    this.save();
  }
};

// Load session on startup
store.load();

// AIOS Server process
let serverProcess = null;
let pocketbaseProcess = null;

// Windows
let mainWindow = null;
let browserView = null;

// Shared session for browser (persisted to disk)
const BROWSER_PARTITION = 'persist:aios-browser';

// Server port
const SERVER_PORT = 8080;
const POCKETBASE_PORT = 8090;

// Splash screen timing
const SPLASH_MIN_DURATION = 5000; // 5 seconds for the wow factor

/**
 * Start PocketBase database server
 */
function startPocketBase() {
  return new Promise((resolve, reject) => {
    const pocketbasePath = path.join(__dirname, '../../pocketbase/pocketbase');
    const pbDataDir = path.join(__dirname, '../../pocketbase/pb_data');

    console.log('[AIOS] Starting PocketBase...');
    console.log('[AIOS] PocketBase data dir:', pbDataDir);

    pocketbaseProcess = spawn(pocketbasePath, [
      'serve',
      `--http=0.0.0.0:${POCKETBASE_PORT}`,
      `--dir=${pbDataDir}`
    ]);

    pocketbaseProcess.stdout.on('data', (data) => {
      console.log(`[PocketBase] ${data}`);
      // PocketBase is ready when we see "Server started"
      if (data.toString().includes('Server started')) {
        console.log('[AIOS] PocketBase ready');
        resolve();
      }
    });

    pocketbaseProcess.stderr.on('data', (data) => {
      console.error(`[PocketBase Error] ${data}`);
    });

    pocketbaseProcess.on('error', (err) => {
      console.error('[PocketBase] Failed to start:', err);
      reject(err);
    });

    // Timeout in case PocketBase doesn't print expected message
    setTimeout(() => {
      console.log('[AIOS] PocketBase startup timeout - assuming ready');
      resolve();
    }, 3000);
  });
}

/**
 * Start the AIOS Express server
 */
function startServer() {
  return new Promise((resolve, reject) => {
    const serverPath = path.join(__dirname, '../server/os.js');

    serverProcess = spawn('node', [serverPath], {
      cwd: path.join(__dirname, '../..'),  // AIOS root
      env: { ...process.env, PORT: SERVER_PORT }
    });

    serverProcess.stdout.on('data', (data) => {
      console.log(`[AIOS Server] ${data}`);
      // Server is ready when we see the banner
      if (data.toString().includes('Running on')) {
        resolve();
      }
    });

    serverProcess.stderr.on('data', (data) => {
      console.error(`[AIOS Server Error] ${data}`);
    });

    serverProcess.on('error', (err) => {
      console.error('[AIOS Server] Failed to start:', err);
      reject(err);
    });

    // Timeout in case server doesn't print expected message
    setTimeout(resolve, 3000);
  });
}

/**
 * Check if user is authenticated and verified
 */
function isUserAuthenticated() {
  const token = store.get('authToken');
  const isVerified = store.get('isVerified');
  return token && isVerified;
}

/**
 * Validate session against PocketBase
 * Returns true if user exists, false if session is stale
 */
async function validateSession() {
  const userId = store.get('userId');
  if (!userId) return false;

  try {
    const response = await fetch(`http://localhost:${SERVER_PORT}/api/auth/me/${userId}`);
    if (!response.ok) {
      console.log('[AIOS] Session validation failed - user not found');
      return false;
    }
    const data = await response.json();
    if (!data.success || !data.user) {
      console.log('[AIOS] Session validation failed - invalid response');
      return false;
    }
    console.log(`[AIOS] Session validated for ${data.user.email}`);
    return true;
  } catch (error) {
    console.log('[AIOS] Session validation error:', error.message);
    return false;
  }
}

/**
 * Clear session if user no longer exists in database
 */
async function clearStaleSession() {
  const isValid = await validateSession();
  if (!isValid && store.get('userId')) {
    console.log('[AIOS] Clearing stale session - user no longer exists');
    store.clear();
    return true; // Session was cleared
  }
  return false; // Session is valid or empty
}

/**
 * Get stored user info
 */
function getUserInfo() {
  return {
    token: store.get('authToken'),
    userId: store.get('userId'),
    email: store.get('userEmail'),
    preferredName: store.get('preferredName'),
    isVerified: store.get('isVerified')
  };
}

/**
 * Determine which page to load after splash
 */
function getStartPage() {
  const token = store.get('authToken');
  const isVerified = store.get('isVerified');

  if (token && isVerified) {
    // User has session - show lock screen (quick unlock)
    return `http://localhost:${SERVER_PORT}/lock/`;
  } else if (token) {
    // Has token but not verified - go to auth to complete verification
    return `http://localhost:${SERVER_PORT}/auth/`;
  } else {
    // No session - full auth
    return `http://localhost:${SERVER_PORT}/auth/`;
  }
}

/**
 * Create the main AIOS window (starts with splash)
 */
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    title: 'AIOS',
    backgroundColor: '#000000',  // Black for dramatic splash
    frame: false,  // Remove system title bar
    show: false,   // Don't show until ready
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  // Track splash timing
  const splashStartTime = Date.now();

  // Load splash screen first
  mainWindow.loadURL(`http://localhost:${SERVER_PORT}/splash/`);

  // Show window maximized when splash is loaded
  mainWindow.webContents.once('did-finish-load', () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  // After splash minimum duration, transition to auth or desktop
  const transitionToNextScreen = () => {
    const elapsed = Date.now() - splashStartTime;
    const remaining = Math.max(0, SPLASH_MIN_DURATION - elapsed);

    setTimeout(() => {
      const nextPage = getStartPage();
      console.log(`[AIOS] Transitioning to: ${nextPage}`);
      mainWindow.loadURL(nextPage);
    }, remaining);
  };

  // Wait for server ready signal OR timeout
  mainWindow.webContents.once('did-finish-load', () => {
    // Give splash at least minimum duration
    transitionToNextScreen();
  });

  // Open DevTools ONLY if explicitly requested with --dev flag
  const isDev = process.argv.includes('--dev') || process.argv.includes('--inspect');
  if (isDev) {
    mainWindow.webContents.openDevTools();
    console.log('[AIOS] DevTools opened (--dev flag detected)');
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

/**
 * Create Browser view (embedded Brave-like browser)
 */
function createBrowserView(url = 'https://google.com') {
  if (browserView) {
    // Already exists, just navigate
    browserView.webContents.loadURL(url);
    mainWindow.setBrowserView(browserView);
    positionBrowserView();
    return;
  }

  // Create persistent session for browser
  const browserSession = session.fromPartition(BROWSER_PARTITION);

  browserView = new BrowserView({
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      session: browserSession,
      // Enable features for better compatibility
      webSecurity: true,
      allowRunningInsecureContent: false
    }
  });

  mainWindow.setBrowserView(browserView);
  positionBrowserView();
  browserView.webContents.loadURL(url);

  // Enable DevTools for browser view in dev mode
  if (process.argv.includes('--dev')) {
    browserView.webContents.openDevTools({ mode: 'detach' });
  }

  console.log('[AOS Browser] View created with persistent session');
}

/**
 * Position browser view within window
 */
function positionBrowserView() {
  if (!browserView || !mainWindow) return;

  const [width, height] = mainWindow.getContentSize();
  // Titlebar: 36px, Header: 60px, Browser toolbar: 50px, Dock: 90px
  browserView.setBounds({
    x: 0,
    y: 146, // Titlebar + Header + toolbar
    width: width,
    height: height - 236  // Leave room for titlebar, header, toolbar, dock
  });
}

/**
 * Hide browser view
 */
function hideBrowserView() {
  if (mainWindow && browserView) {
    mainWindow.removeBrowserView(browserView);
  }
}

/**
 * Get browser session cookies (for AVP integration)
 */
async function getBrowserCookies(url) {
  const browserSession = session.fromPartition(BROWSER_PARTITION);
  return await browserSession.cookies.get({ url });
}

/**
 * IPC Handlers - Communication with renderer
 */
function setupIPC() {
  // ============ AUTH HANDLERS ============

  // Store auth session
  ipcMain.handle('auth:setSession', async (event, { token, userId, email, preferredName, isVerified }) => {
    store.set('authToken', token);
    store.set('userId', userId);
    store.set('userEmail', email);
    store.set('preferredName', preferredName);
    store.set('isVerified', isVerified || false);
    console.log(`[AIOS] Session stored for ${email}`);
    return { success: true };
  });

  // Get auth session
  ipcMain.handle('auth:getSession', async () => {
    return getUserInfo();
  });

  // Clear auth session (logout)
  ipcMain.handle('auth:clearSession', async () => {
    store.clear();
    console.log('[AIOS] Session cleared');
    return { success: true };
  });

  // Check if authenticated
  ipcMain.handle('auth:isAuthenticated', async () => {
    return isUserAuthenticated();
  });

  // Navigate to desktop (after successful auth)
  ipcMain.handle('auth:goToDesktop', async () => {
    if (mainWindow) {
      mainWindow.loadURL(`http://localhost:${SERVER_PORT}/desktop/`);
    }
    return { success: true };
  });

  // Navigate to auth (for Switch Profile - does NOT clear session)
  // Use auth:clearSession first if you want a full logout
  ipcMain.handle('auth:goToAuth', async () => {
    if (mainWindow) {
      mainWindow.loadURL(`http://localhost:${SERVER_PORT}/auth/`);
    }
    return { success: true };
  });

  // Navigate to lock screen
  ipcMain.handle('auth:goToLock', async () => {
    if (mainWindow) {
      mainWindow.loadURL(`http://localhost:${SERVER_PORT}/lock/`);
    }
    return { success: true };
  });

  // ============ BROWSER HANDLERS ============

  // Open browser view
  ipcMain.handle('browser:open', async (event, url) => {
    createBrowserView(url || 'https://google.com');
    return { success: true };
  });

  // Close browser view
  ipcMain.handle('browser:close', async () => {
    hideBrowserView();
    return { success: true };
  });

  // Navigate browser
  ipcMain.handle('browser:navigate', async (event, url) => {
    if (browserView) {
      browserView.webContents.loadURL(url);
      return { success: true };
    }
    return { success: false, error: 'No browser view' };
  });

  // Get cookies for AVP
  ipcMain.handle('browser:getCookies', async (event, url) => {
    return await getBrowserCookies(url);
  });

  // Get browser session partition name (for AVP to connect)
  ipcMain.handle('browser:getSession', async () => {
    return { partition: BROWSER_PARTITION };
  });

  // ============ WINDOW HANDLERS ============

  // Window controls
  ipcMain.handle('window:minimize', () => {
    if (mainWindow) mainWindow.minimize();
  });

  ipcMain.handle('window:maximize', () => {
    if (mainWindow) {
      if (mainWindow.isMaximized()) {
        mainWindow.unmaximize();
      } else {
        mainWindow.maximize();
      }
    }
  });

  ipcMain.handle('window:close', () => {
    if (mainWindow) mainWindow.close();
  });

  ipcMain.handle('window:isMaximized', () => {
    return mainWindow ? mainWindow.isMaximized() : false;
  });

  // ============ SYSTEM HANDLERS ============

  // Restart app (session should be cleared by caller first)
  ipcMain.handle('system:restart', async () => {
    console.log('[AIOS] System restart requested');
    app.relaunch();
    app.exit(0);
    return { success: true };
  });

  // Shutdown app (session should be cleared by caller first)
  ipcMain.handle('system:shutdown', async () => {
    console.log('[AIOS] System shutdown requested');
    app.exit(0);
    return { success: true };
  });
}

/**
 * App lifecycle
 */
app.whenReady().then(async () => {
  console.log('');
  console.log('  ╔═══════════════════════════════════════════╗');
  console.log('  ║                                           ║');
  console.log('  ║              AIOS v1.0                    ║');
  console.log('  ║            by StarterNode                 ║');
  console.log('  ║                                           ║');
  console.log('  ╚═══════════════════════════════════════════╝');
  console.log('');

  // Start PocketBase database first
  console.log('[AIOS] Starting PocketBase...');
  await startPocketBase();
  console.log('[AIOS] PocketBase running on port ' + POCKETBASE_PORT);

  // Start the Express server
  console.log('[AIOS] Starting server...');
  await startServer();
  console.log('[AIOS] Server running on port ' + SERVER_PORT);

  // Validate session against database - clear if user no longer exists
  console.log('[AIOS] Validating session...');
  const sessionCleared = await clearStaleSession();
  if (sessionCleared) {
    console.log('[AIOS] Stale session cleared - will show first boot flow');
  }

  // Setup IPC handlers
  setupIPC();

  // Create main window (starts with splash)
  createMainWindow();

  // Handle window resize for browser view
  if (mainWindow) {
    mainWindow.on('resize', positionBrowserView);
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  // Kill server processes
  if (serverProcess) {
    serverProcess.kill();
  }
  if (pocketbaseProcess) {
    pocketbaseProcess.kill();
  }

  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (serverProcess) {
    serverProcess.kill();
  }
  if (pocketbaseProcess) {
    pocketbaseProcess.kill();
  }
});
