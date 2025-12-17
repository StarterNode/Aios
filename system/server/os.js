/**
 * AIOS - Main Server
 * by StarterNode
 *
 * Agentic Operating System
 *
 * This is the kernel. It serves:
 * - Splash screen (/splash)
 * - Auth (/auth)
 * - Desktop (/desktop)
 * - Apps (/settings, /files, etc.)
 * - API routes (/api/*)
 */

require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');
const BrowserApp = require('../../apps/browser');

// Import routes
const authRoutes = require('./routes/auth');
const authService = require('./services/auth');
const filesService = require('./services/files');
const terminalService = require('./services/terminal');

// Brahman - AI foundation layer
const brahman = require('../brahman');
const brahmanTools = require('../brahman/tools');
const brahmanProviders = require('../brahman/providers');

const app = express();
const server = http.createServer(app);

// WebSocket server for terminal
const wss = new WebSocket.Server({ server, path: '/ws/terminal' });

// App instances
const browserApp = new BrowserApp();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(express.json());

// Static files
app.use('/desktop', express.static(path.join(__dirname, '../desktop')));
app.use('/desktop/auth', express.static(path.join(__dirname, '../desktop/auth')));
app.use('/desktop/desktop', express.static(path.join(__dirname, '../desktop/desktop')));
app.use('/desktop/lock', express.static(path.join(__dirname, '../desktop/lock')));
app.use('/desktop/settings', express.static(path.join(__dirname, '../desktop/settings')));
app.use('/desktop/components', express.static(path.join(__dirname, '../desktop/components')));
app.use('/assets', express.static(path.join(__dirname, '../../assets')));

// ============================================
// ROUTES
// ============================================

// Root - Redirect to splash
app.get('/', (req, res) => {
  res.redirect('/splash');
});

// Splash Screen (first thing users see)
app.get('/splash', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/splash.html'));
});
app.get('/splash/', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/splash.html'));
});

// Auth Screen (registration/login)
app.get('/auth', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/auth.html'));
});
app.get('/auth/', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/auth.html'));
});

// Desktop (main OS interface)
app.get('/desktop', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/desktop.html'));
});
app.get('/desktop/', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/desktop.html'));
});

// Lock Screen
app.get('/lock', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/lock.html'));
});
app.get('/lock/', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/lock.html'));
});

// ============================================
// API ROUTES
// ============================================

// Auth routes
app.use('/api/auth', authRoutes);

// User info (for desktop)
app.get('/api/user', async (req, res) => {
  // Get user ID from Authorization header or query param
  const authHeader = req.headers.authorization;
  const userId = req.query.userId;

  if (userId) {
    try {
      const user = await authService.getUser(userId);
      res.json({
        name: user.name,
        preferredName: user.preferredName || user.name,
        email: user.email,
        apps: ['terminal', 'files', 'settings']
      });
      return;
    } catch (error) {
      console.error('[OS] Failed to get user:', error);
    }
  }

  // Fallback to default (should not happen if auth flow is correct)
  res.json({
    name: 'User',
    preferredName: 'User',
    email: '',
    apps: ['terminal', 'files', 'settings']
  });
});

// Recent activity
app.get('/api/recent-activity', (req, res) => {
  res.json([]);
});

// ============================================
// VERIFICATION PAGES
// ============================================

// Phone verification page
app.get('/verify-phone', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/verify-phone.html'));
});

// Email verification page
app.get('/verify-email', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/verify-email.html'));
});

// ============================================
// APP ROUTES
// ============================================

// Settings
app.get('/settings', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/settings.html'));
});
app.get('/settings/', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/settings.html'));
});

// Files app page
app.get('/files', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/files.html'));
});
app.get('/files/', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/files.html'));
});

// Terminal app page
app.get('/terminal', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/terminal.html'));
});
app.get('/terminal/', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/terminal.html'));
});

// Recovery mode page
app.get('/recovery', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/recovery.html'));
});
app.get('/recovery/', (req, res) => {
  res.sendFile(path.join(__dirname, '../desktop/recovery.html'));
});

// ============================================
// FILES API (Admin/Single-User OS Mode)
// ============================================

// List directory - for single admin OS, no userId required
app.get('/api/files/list', async (req, res) => {
  const filePath = req.query.path || '';

  try {
    const result = await filesService.listDirectoryAdmin(filePath);
    res.json(result);
  } catch (error) {
    console.error('[Files] List error:', error);
    res.status(400).json({ error: error.message });
  }
});

// Get file info
app.get('/api/files/info', async (req, res) => {
  const filePath = req.query.path || '';

  try {
    const result = await filesService.getInfoAdmin(filePath);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Read file
app.get('/api/files/read', async (req, res) => {
  const filePath = req.query.path;

  if (!filePath) {
    return res.status(400).json({ error: 'Path required' });
  }

  try {
    const result = await filesService.readFileAdmin(filePath);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create directory
app.post('/api/files/mkdir', async (req, res) => {
  const { path: filePath } = req.body;

  if (!filePath) {
    return res.status(400).json({ error: 'Path required' });
  }

  try {
    const result = await filesService.createDirectoryAdmin(filePath);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Write file
app.post('/api/files/write', async (req, res) => {
  const { path: filePath, content } = req.body;

  if (!filePath) {
    return res.status(400).json({ error: 'Path required' });
  }

  try {
    const result = await filesService.writeFileAdmin(filePath, content || '');
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete file/directory
app.delete('/api/files/delete', async (req, res) => {
  const filePath = req.query.path;

  if (!filePath) {
    return res.status(400).json({ error: 'Path required' });
  }

  try {
    const result = await filesService.deleteItemAdmin(filePath);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Rename/move file
app.post('/api/files/rename', async (req, res) => {
  const { oldPath, newPath } = req.body;

  if (!oldPath || !newPath) {
    return res.status(400).json({ error: 'Old path and new path required' });
  }

  try {
    const result = await filesService.renameItemAdmin(oldPath, newPath);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ============================================
// TERMINAL WEBSOCKET
// ============================================

wss.on('connection', async (ws, req) => {
  // Parse user ID from query string
  const url = new URL(req.url, 'http://localhost');
  const userId = url.searchParams.get('userId');

  if (!userId) {
    ws.close(1008, 'User ID required');
    return;
  }

  try {
    const user = await authService.getUser(userId);
    const sessionId = `term_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Create terminal
    const pty = terminalService.createTerminal(sessionId, user);

    // Send terminal output to WebSocket
    pty.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'output', data: data }));
      }
    });

    // Handle terminal exit
    pty.onExit(({ exitCode }) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'exit', code: exitCode }));
        ws.close();
      }
    });

    // Handle incoming messages
    ws.on('message', (message) => {
      try {
        const msg = JSON.parse(message);

        switch (msg.type) {
          case 'input':
            terminalService.writeToTerminal(sessionId, msg.data);
            break;
          case 'resize':
            terminalService.resizeTerminal(sessionId, msg.cols, msg.rows);
            break;
        }
      } catch (err) {
        console.error('[Terminal] Message error:', err);
      }
    });

    // Handle WebSocket close
    ws.on('close', () => {
      terminalService.killTerminal(sessionId);
    });

    // Send ready message
    ws.send(JSON.stringify({ type: 'ready', sessionId: sessionId }));

  } catch (error) {
    console.error('[Terminal] Connection error:', error);
    ws.close(1011, 'Failed to create terminal');
  }
});

// ============================================
// BRAHMAN API (AI Foundation Layer)
// ============================================

// Get Brahman status
app.get('/api/brahman/status', async (req, res) => {
  try {
    const status = brahman.getStatus();
    const providerHealth = await brahmanProviders.checkAllProviders();
    res.json({ ...status, providerHealth });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get available tools
app.get('/api/brahman/tools', (req, res) => {
  res.json(brahman.getAvailableTools());
});

// Execute tool
app.post('/api/brahman/tools/execute', async (req, res) => {
  const { tool, params, userHome } = req.body;

  if (!tool) {
    return res.status(400).json({ error: 'Tool name required' });
  }

  try {
    let result;

    // Route to appropriate tool
    switch (tool) {
      // File tools
      case 'list_files':
        result = await brahmanTools.files.listFiles(params.path, userHome);
        break;
      case 'read_file':
        result = await brahmanTools.files.readFile(params.path, userHome);
        break;
      case 'write_file':
        result = await brahmanTools.files.writeFile(params.path, params.content, userHome);
        break;
      case 'delete_file':
        result = await brahmanTools.files.deleteFile(params.path, userHome);
        break;
      case 'file_info':
        result = await brahmanTools.files.fileInfo(params.path, userHome);
        break;

      // Terminal tools
      case 'terminal_read':
        result = await brahmanTools.terminal.terminalBridge.getOutput(params.lines || 50);
        break;
      case 'terminal_send':
        result = await brahmanTools.terminal.terminalBridge.sendInput(params.text, params.pressEnter !== false);
        break;
      case 'terminal_key':
        result = await brahmanTools.terminal.terminalBridge.sendKey(params.key);
        break;
      case 'exec':
        result = await brahmanTools.terminal.execCommand(params.command, params.options);
        break;

      // System tools
      case 'system_info':
        result = await brahmanTools.system.getSystemInfo();
        break;
      case 'network_status':
        result = await brahmanTools.system.getNetworkStatus();
        break;
      case 'service_status':
        result = await brahmanTools.system.getServiceStatus();
        break;
      case 'wifi_scan':
        result = await brahmanTools.system.scanWifi();
        break;
      case 'wifi_connect':
        result = await brahmanTools.system.connectWifi(params.ssid, params.password);
        break;

      // Browser tools
      case 'browser_status':
        result = await brahmanTools.browser.getStatus();
        break;
      case 'browser_targets':
        result = await brahmanTools.browser.getTargets();
        break;
      case 'browser_navigate':
        result = await brahmanTools.browser.navigate(params.url);
        break;

      default:
        return res.status(400).json({ error: `Unknown tool: ${tool}` });
    }

    res.json({ success: true, result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// SETTINGS API (Provider Configuration)
// ============================================

// Get all providers
app.get('/api/settings/providers', (req, res) => {
  const config = brahman.loadProvidersConfig();
  // Don't send API keys to client - mask them
  const masked = {
    active: config.active,
    providers: {}
  };

  for (const [id, p] of Object.entries(config.providers)) {
    masked.providers[id] = {
      ...p,
      apiKey: p.apiKey ? '••••••••' + (p.apiKey.slice(-4) || '') : null
    };
  }

  res.json(masked);
});

// Update/create provider (fully dynamic - no hardcoded providers)
app.post('/api/settings/providers/:providerId', (req, res) => {
  const { providerId } = req.params;
  const { name, apiUrl, apiKey, model, enabled } = req.body;

  try {
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (apiUrl !== undefined) updates.apiUrl = apiUrl;
    if (apiKey !== undefined) updates.apiKey = apiKey;
    if (model !== undefined) updates.model = model;
    if (enabled !== undefined) updates.enabled = enabled;

    const result = brahman.updateProvider(providerId, updates);
    res.json({ success: true, provider: {
      ...result,
      apiKey: result.apiKey ? '••••••••' + (result.apiKey.slice(-4) || '') : null
    }});
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete provider
app.delete('/api/settings/providers/:providerId', (req, res) => {
  const { providerId } = req.params;

  try {
    brahman.deleteProvider(providerId);
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Set active provider
app.post('/api/settings/providers/:providerId/activate', (req, res) => {
  const { providerId } = req.params;

  try {
    brahman.setActiveProvider(providerId);
    res.json({ success: true, active: providerId });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Test provider connection
app.post('/api/settings/providers/:providerId/test', async (req, res) => {
  const { providerId } = req.params;

  try {
    const config = brahman.loadProvidersConfig();
    const providerConfig = config.providers[providerId];

    if (!providerConfig) {
      return res.status(404).json({ error: 'Provider not found' });
    }

    const provider = brahmanProviders.createProvider(providerId, providerConfig);
    const health = await provider.healthCheck();

    res.json({ success: health.healthy, ...health });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// BROWSER API
// ============================================

// Browser - launches native Brave
app.post('/api/browser/launch', (req, res) => {
  const url = req.body.url || 'https://google.com';
  const result = browserApp.launch(url);
  res.json(result);
});

app.post('/api/browser/close', (req, res) => {
  const result = browserApp.close();
  res.json(result);
});

app.get('/api/browser/status', (req, res) => {
  res.json(browserApp.status());
});

// ============================================
// START SERVER
// ============================================

server.listen(PORT, () => {
  console.log('');
  console.log('  ╔═══════════════════════════════════════════╗');
  console.log('  ║                                           ║');
  console.log('  ║              AIOS v1.4                    ║');
  console.log('  ║            by StarterNode                 ║');
  console.log('  ║                                           ║');
  console.log(`  ║   Running on: http://localhost:${PORT}       ║`);
  console.log('  ║   Terminal WS: ws://localhost:${PORT}/ws/terminal ║');
  console.log('  ║                                           ║');
  console.log('  ╚═══════════════════════════════════════════╝');
  console.log('');
});

module.exports = { app, server };
