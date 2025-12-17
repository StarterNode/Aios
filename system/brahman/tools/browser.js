/**
 * Brahman Browser Tools
 *
 * Control the browser via Chrome DevTools Protocol (CDP).
 * Used on bare metal where Chromium runs with --remote-debugging-port.
 */

const CDP_PORT = process.env.CDP_PORT || 9222;
const CDP_HOST = process.env.CDP_HOST || '127.0.0.1';

/**
 * Get CDP WebSocket endpoint
 */
async function getCDPEndpoint() {
  try {
    const response = await fetch(`http://${CDP_HOST}:${CDP_PORT}/json/version`);
    if (!response.ok) {
      throw new Error(`CDP not available: ${response.status}`);
    }
    const data = await response.json();
    return {
      available: true,
      webSocketDebuggerUrl: data.webSocketDebuggerUrl,
      browser: data.Browser,
      protocolVersion: data['Protocol-Version']
    };
  } catch (err) {
    return {
      available: false,
      error: err.message
    };
  }
}

/**
 * Get list of browser targets (tabs)
 */
async function getTargets() {
  try {
    const response = await fetch(`http://${CDP_HOST}:${CDP_PORT}/json/list`);
    if (!response.ok) {
      throw new Error(`CDP not available: ${response.status}`);
    }
    const targets = await response.json();

    return {
      success: true,
      targets: targets.map(t => ({
        id: t.id,
        type: t.type,
        title: t.title,
        url: t.url,
        webSocketDebuggerUrl: t.webSocketDebuggerUrl
      }))
    };
  } catch (err) {
    return {
      success: false,
      error: err.message,
      targets: []
    };
  }
}

/**
 * Navigate to URL
 * Note: Full implementation requires WebSocket connection to CDP
 * This is a simplified HTTP-based approach for basic navigation
 */
async function navigate(url) {
  try {
    // Get first page target
    const { targets } = await getTargets();
    const pageTarget = targets.find(t => t.type === 'page');

    if (!pageTarget) {
      throw new Error('No browser page found');
    }

    // For full CDP control, we'd connect via WebSocket
    // For now, return the target info and URL for manual navigation
    return {
      success: true,
      targetId: pageTarget.id,
      requestedUrl: url,
      currentUrl: pageTarget.url,
      note: 'Full CDP navigation requires WebSocket. Use Electron browser:navigate for embedded browser.'
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
}

/**
 * Get browser status
 */
async function getStatus() {
  const endpoint = await getCDPEndpoint();
  const targets = endpoint.available ? await getTargets() : { targets: [] };

  return {
    available: endpoint.available,
    browser: endpoint.browser || null,
    host: CDP_HOST,
    port: CDP_PORT,
    pageCount: targets.targets.filter(t => t.type === 'page').length,
    error: endpoint.error || null
  };
}

/**
 * Create new browser tab
 */
async function createTab(url = 'about:blank') {
  try {
    const response = await fetch(`http://${CDP_HOST}:${CDP_PORT}/json/new?${encodeURIComponent(url)}`);
    if (!response.ok) {
      throw new Error(`Failed to create tab: ${response.status}`);
    }
    const target = await response.json();

    return {
      success: true,
      target: {
        id: target.id,
        url: target.url,
        webSocketDebuggerUrl: target.webSocketDebuggerUrl
      }
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
}

/**
 * Close browser tab
 */
async function closeTab(targetId) {
  try {
    const response = await fetch(`http://${CDP_HOST}:${CDP_PORT}/json/close/${targetId}`);
    if (!response.ok) {
      throw new Error(`Failed to close tab: ${response.status}`);
    }

    return {
      success: true,
      targetId
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
}

/**
 * Activate (focus) a browser tab
 */
async function activateTab(targetId) {
  try {
    const response = await fetch(`http://${CDP_HOST}:${CDP_PORT}/json/activate/${targetId}`);
    if (!response.ok) {
      throw new Error(`Failed to activate tab: ${response.status}`);
    }

    return {
      success: true,
      targetId
    };
  } catch (err) {
    return {
      success: false,
      error: err.message
    };
  }
}

module.exports = {
  CDP_PORT,
  CDP_HOST,
  getCDPEndpoint,
  getTargets,
  navigate,
  getStatus,
  createTab,
  closeTab,
  activateTab
};
