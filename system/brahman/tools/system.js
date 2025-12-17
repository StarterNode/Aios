/**
 * Brahman System Tools
 *
 * System information, network status, service management.
 * Used by AI to understand and manage the AIOS environment.
 */

const { exec } = require('child_process');
const { promisify } = require('util');
const os = require('os');
const fs = require('fs').promises;
const path = require('path');

const execAsync = promisify(exec);

const AIOS_ROOT = process.env.AIOS_ROOT || '/aios';

/**
 * Get system information
 */
async function getSystemInfo() {
  const uptime = os.uptime();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();

  // Get disk usage
  let diskUsage = null;
  try {
    const { stdout } = await execAsync("df -h / | tail -1 | awk '{print $2,$3,$4,$5}'");
    const [total, used, available, percent] = stdout.trim().split(' ');
    diskUsage = { total, used, available, percent };
  } catch (e) {
    // Ignore disk errors
  }

  // Get CPU info
  const cpus = os.cpus();

  return {
    hostname: os.hostname(),
    platform: os.platform(),
    arch: os.arch(),
    release: os.release(),
    uptime: {
      seconds: uptime,
      formatted: formatUptime(uptime)
    },
    memory: {
      total: formatBytes(totalMem),
      free: formatBytes(freeMem),
      used: formatBytes(totalMem - freeMem),
      percentUsed: Math.round((1 - freeMem / totalMem) * 100)
    },
    disk: diskUsage,
    cpu: {
      model: cpus[0]?.model || 'Unknown',
      cores: cpus.length,
      speed: cpus[0]?.speed || 0
    },
    aiosRoot: AIOS_ROOT
  };
}

/**
 * Get network status
 */
async function getNetworkStatus() {
  const interfaces = os.networkInterfaces();
  const result = {
    connected: false,
    interfaces: [],
    internet: false
  };

  // Parse interfaces
  for (const [name, addrs] of Object.entries(interfaces)) {
    if (name === 'lo') continue; // Skip loopback

    for (const addr of addrs) {
      if (addr.family === 'IPv4') {
        result.interfaces.push({
          name,
          address: addr.address,
          netmask: addr.netmask,
          internal: addr.internal
        });
        if (!addr.internal) {
          result.connected = true;
        }
      }
    }
  }

  // Check internet connectivity
  try {
    await execAsync('ping -c 1 -W 2 8.8.8.8', { timeout: 5000 });
    result.internet = true;
  } catch (e) {
    result.internet = false;
  }

  return result;
}

/**
 * Get AIOS service status
 */
async function getServiceStatus() {
  const services = {
    pocketbase: { running: false, pid: null, port: 8090 },
    kernel: { running: false, pid: null, port: 8080 },
    chromium: { running: false, pid: null }
  };

  // Check PID files
  const pidFiles = {
    pocketbase: path.join(AIOS_ROOT, 'runtime', 'pocketbase.pid'),
    kernel: path.join(AIOS_ROOT, 'runtime', 'kernel.pid'),
    chromium: path.join(AIOS_ROOT, 'runtime', 'chromium.pid')
  };

  for (const [service, pidFile] of Object.entries(pidFiles)) {
    try {
      const pid = await fs.readFile(pidFile, 'utf8');
      const pidNum = parseInt(pid.trim(), 10);

      // Check if process is running
      try {
        process.kill(pidNum, 0); // Signal 0 just checks existence
        services[service].running = true;
        services[service].pid = pidNum;
      } catch (e) {
        // Process not running
      }
    } catch (e) {
      // PID file doesn't exist
    }
  }

  // Also check via pgrep
  try {
    const { stdout: pbPid } = await execAsync('pgrep -f "pocketbase serve"');
    if (pbPid.trim()) {
      services.pocketbase.running = true;
      services.pocketbase.pid = parseInt(pbPid.trim().split('\n')[0], 10);
    }
  } catch (e) {}

  try {
    const { stdout: nodePid } = await execAsync('pgrep -f "node.*kernel"');
    if (nodePid.trim()) {
      services.kernel.running = true;
      services.kernel.pid = parseInt(nodePid.trim().split('\n')[0], 10);
    }
  } catch (e) {}

  try {
    const { stdout: chromePid } = await execAsync('pgrep -f "chromium"');
    if (chromePid.trim()) {
      services.chromium.running = true;
      services.chromium.pid = parseInt(chromePid.trim().split('\n')[0], 10);
    }
  } catch (e) {}

  // Check port connectivity
  for (const [service, info] of Object.entries(services)) {
    if (info.port) {
      try {
        await execAsync(`curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:${info.port}`, { timeout: 2000 });
        services[service].responding = true;
      } catch (e) {
        services[service].responding = false;
      }
    }
  }

  return services;
}

/**
 * Scan for WiFi networks
 */
async function scanWifi() {
  try {
    // Try nmcli first (NetworkManager)
    const { stdout } = await execAsync('nmcli -t -f SSID,SIGNAL,SECURITY dev wifi list', { timeout: 10000 });

    const networks = stdout.trim().split('\n')
      .filter(line => line.trim())
      .map(line => {
        const [ssid, signal, security] = line.split(':');
        return {
          ssid: ssid || '(hidden)',
          signal: parseInt(signal, 10) || 0,
          security: security || 'Open',
          secured: security && security !== '--'
        };
      })
      .filter(n => n.ssid !== '(hidden)') // Filter hidden networks
      .sort((a, b) => b.signal - a.signal);

    return {
      success: true,
      networks,
      count: networks.length
    };
  } catch (err) {
    return {
      success: false,
      error: err.message,
      networks: []
    };
  }
}

/**
 * Connect to WiFi network
 */
async function connectWifi(ssid, password) {
  if (!ssid) {
    throw new Error('SSID is required');
  }

  try {
    let cmd;
    if (password) {
      cmd = `nmcli dev wifi connect "${ssid}" password "${password}"`;
    } else {
      cmd = `nmcli dev wifi connect "${ssid}"`;
    }

    await execAsync(cmd, { timeout: 30000 });

    return {
      success: true,
      ssid,
      message: `Connected to ${ssid}`
    };
  } catch (err) {
    return {
      success: false,
      ssid,
      error: err.message
    };
  }
}

/**
 * Get current WiFi status
 */
async function getWifiStatus() {
  try {
    const { stdout } = await execAsync('nmcli -t -f ACTIVE,SSID,SIGNAL dev wifi | grep "^yes"');
    const [, ssid, signal] = stdout.trim().split(':');

    return {
      connected: true,
      ssid,
      signal: parseInt(signal, 10)
    };
  } catch (e) {
    return {
      connected: false,
      ssid: null,
      signal: 0
    };
  }
}

// Helper functions
function formatBytes(bytes) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (bytes >= 1024 && i < units.length - 1) {
    bytes /= 1024;
    i++;
  }
  return `${bytes.toFixed(1)} ${units[i]}`;
}

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);

  return parts.join(' ') || '< 1m';
}

module.exports = {
  getSystemInfo,
  getNetworkStatus,
  getServiceStatus,
  scanWifi,
  connectWifi,
  getWifiStatus,
  AIOS_ROOT
};
