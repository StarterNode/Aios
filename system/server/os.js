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
