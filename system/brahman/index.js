/**
 * Brahman - The AI Foundation Layer for AIOS
 *
 * This is the "body" - the tools, memory, and capabilities.
 * The "brain" (LLM) is rented from configured providers.
 *
 * Architecture:
 * - Tools: Terminal, Files, Browser (CDP), System
 * - Providers: Anthropic, OpenAI, Vast.ai tunnel (configurable)
 * - Memory: Per-session context storage
 *
 * NO HARDCODED VALUES - All config via /aios/config/providers.json
 */

const path = require('path');
const fs = require('fs');

// Paths
const BRAHMAN_ROOT = __dirname;
const TOOLS_PATH = path.join(BRAHMAN_ROOT, 'tools');
const MEMORY_PATH = path.join(BRAHMAN_ROOT, 'memory');
const PROVIDERS_PATH = path.join(BRAHMAN_ROOT, 'providers');

// Config file location (user-editable via Settings UI)
const CONFIG_PATH = process.env.AIOS_CONFIG_PATH || '/aios/config';
const PROVIDERS_CONFIG = path.join(CONFIG_PATH, 'providers.json');

/**
 * Load provider configuration
 * NO HARDCODED PROVIDERS - fully dynamic, user adds via Settings UI
 */
function loadProvidersConfig() {
  // Empty default - no hardcoded providers
  const defaultConfig = {
    active: null,
    providers: {}
  };

  try {
    if (fs.existsSync(PROVIDERS_CONFIG)) {
      const data = fs.readFileSync(PROVIDERS_CONFIG, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('[Brahman] Error loading providers config:', err.message);
  }

  return defaultConfig;
}

/**
 * Save provider configuration
 */
function saveProvidersConfig(config) {
  try {
    const configDir = path.dirname(PROVIDERS_CONFIG);
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    fs.writeFileSync(PROVIDERS_CONFIG, JSON.stringify(config, null, 2));
    return true;
  } catch (err) {
    console.error('[Brahman] Error saving providers config:', err.message);
    return false;
  }
}

/**
 * Get the active provider configuration
 */
function getActiveProvider() {
  const config = loadProvidersConfig();
  if (!config.active || !config.providers[config.active]) {
    return null;
  }
  const provider = config.providers[config.active];
  if (!provider.enabled || !provider.apiUrl) {
    return null;
  }
  return {
    id: config.active,
    ...provider
  };
}

/**
 * Set the active provider
 */
function setActiveProvider(providerId) {
  const config = loadProvidersConfig();
  if (!config.providers[providerId]) {
    throw new Error(`Unknown provider: ${providerId}`);
  }
  config.active = providerId;
  saveProvidersConfig(config);
  return config.providers[providerId];
}

/**
 * Update or create provider settings (fully dynamic)
 */
function updateProvider(providerId, settings) {
  const config = loadProvidersConfig();
  // Create provider if it doesn't exist
  if (!config.providers[providerId]) {
    config.providers[providerId] = {
      name: settings.name || providerId,
      apiUrl: null,
      apiKey: null,
      model: null,
      enabled: false
    };
  }
  config.providers[providerId] = {
    ...config.providers[providerId],
    ...settings
  };
  saveProvidersConfig(config);
  return config.providers[providerId];
}

/**
 * Delete a provider
 */
function deleteProvider(providerId) {
  const config = loadProvidersConfig();
  if (!config.providers[providerId]) {
    throw new Error(`Provider not found: ${providerId}`);
  }
  // If deleting the active provider, clear active
  if (config.active === providerId) {
    config.active = null;
  }
  delete config.providers[providerId];
  saveProvidersConfig(config);
  return true;
}

/**
 * Get all available tools
 */
function getAvailableTools() {
  return {
    // File System Tools
    files: [
      { name: 'list_files', description: 'List directory contents', category: 'files' },
      { name: 'read_file', description: 'Read file contents', category: 'files' },
      { name: 'write_file', description: 'Write/create files', category: 'files' },
      { name: 'delete_file', description: 'Delete file or directory', category: 'files' },
      { name: 'file_info', description: 'Get file metadata', category: 'files' }
    ],
    // Terminal Tools
    terminal: [
      { name: 'terminal_read', description: 'Read terminal output', category: 'terminal' },
      { name: 'terminal_send', description: 'Type into terminal', category: 'terminal' },
      { name: 'terminal_key', description: 'Send special key (Ctrl+C, etc)', category: 'terminal' },
      { name: 'exec', description: 'Execute command directly', category: 'terminal' }
    ],
    // Browser Tools (CDP)
    browser: [
      { name: 'browser_navigate', description: 'Go to URL', category: 'browser' },
      { name: 'browser_click', description: 'Click element', category: 'browser' },
      { name: 'browser_type', description: 'Type into field', category: 'browser' },
      { name: 'browser_scroll', description: 'Scroll page', category: 'browser' },
      { name: 'browser_screenshot', description: 'Take screenshot', category: 'browser' },
      { name: 'browser_get_state', description: 'Get page info', category: 'browser' }
    ],
    // System Tools
    system: [
      { name: 'system_info', description: 'Get system information', category: 'system' },
      { name: 'network_status', description: 'Check network connectivity', category: 'system' },
      { name: 'service_status', description: 'Check AIOS services', category: 'system' },
      { name: 'wifi_scan', description: 'Scan for WiFi networks', category: 'system' },
      { name: 'wifi_connect', description: 'Connect to WiFi network', category: 'system' }
    ]
  };
}

/**
 * Check if Brahman has a working AI provider
 */
function hasActiveProvider() {
  return getActiveProvider() !== null;
}

/**
 * Get Brahman status
 */
function getStatus() {
  const config = loadProvidersConfig();
  const activeProvider = getActiveProvider();

  return {
    ready: activeProvider !== null,
    activeProvider: activeProvider ? {
      id: config.active,
      name: activeProvider.name,
      model: activeProvider.model
    } : null,
    providers: Object.entries(config.providers).map(([id, p]) => ({
      id,
      name: p.name,
      enabled: p.enabled,
      configured: !!(p.apiUrl && (p.apiKey || id === 'vast'))
    })),
    tools: getAvailableTools()
  };
}

module.exports = {
  // Paths
  BRAHMAN_ROOT,
  TOOLS_PATH,
  MEMORY_PATH,
  PROVIDERS_PATH,
  PROVIDERS_CONFIG,

  // Provider management (fully dynamic - no hardcoded providers)
  loadProvidersConfig,
  saveProvidersConfig,
  getActiveProvider,
  setActiveProvider,
  updateProvider,
  deleteProvider,
  hasActiveProvider,

  // Tools
  getAvailableTools,

  // Status
  getStatus
};
