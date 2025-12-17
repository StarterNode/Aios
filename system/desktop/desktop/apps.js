/**
 * AIOS Desktop - App Management
 * Handles launching programs: Files, Terminal, Settings
 */

const DesktopApps = {
  /**
   * Launch an app by ID
   */
  async launch(appId) {
    const app = DesktopState.APPS[appId];
    if (!app) return;

    console.log(`[AIOS Desktop] Launching ${app.name}...`);
    DesktopState.currentApp = appId;

    // Browser - special handling
    if (appId === 'browser') {
      await this.launchBrowser();
      return;
    }

    // Other native apps
    if (app.native && app.launchApi) {
      await this.launchNativeApp(app);
      return;
    }

    // Settings - full page redirect (not windowed)
    if (appId === 'settings') {
      window.location.href = '/settings';
      return;
    }

    // Check if window already exists for this app
    const windowId = `app-${appId}`;
    if (WindowManager.exists(windowId)) {
      // Focus existing window
      const win = WindowManager.windows.get(windowId);
      if (win.minimized) {
        WindowManager.restore(windowId);
      } else {
        WindowManager.focus(windowId);
      }
      return;
    }

    // Open app in window manager (uses AppRegistry to render directly)
    WindowManager.create({
      id: windowId,
      title: app.name,
      icon: app.icon,
      appId: appId,  // App ID for AppRegistry lookup
      width: app.windowWidth || 900,
      height: app.windowHeight || 600
    });
  },

  /**
   * Launch browser app
   */
  async launchBrowser() {
    if (window.aios && window.aios.isElectron) {
      console.log('[AIOS Desktop] Opening browser in Electron view...');
      await window.aios.browser.open('https://google.com');
      DesktopBrowser.showToolbar();
      DesktopDock.render();
    } else {
      // Fallback: call API to launch native browser
      try {
        const response = await fetch('/api/browser/launch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: 'https://google.com' })
        });
        const result = await response.json();
        console.log('[AIOS Desktop] Native browser launched:', result);
      } catch (error) {
        console.error('[AIOS Desktop] Failed to launch browser:', error);
      }
    }
  },

  /**
   * Launch a native app
   */
  async launchNativeApp(app) {
    try {
      const response = await fetch(app.launchApi, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: 'https://google.com' })
      });
      const result = await response.json();
      console.log('[AIOS Desktop] Native app launched:', result);
      DesktopState.currentApp = null;
    } catch (error) {
      console.error('[AIOS Desktop] Failed to launch native app:', error);
    }
  },

  /**
   * Close current app
   */
  close() {
    DesktopState.currentApp = null;
    const appWindow = document.getElementById('appWindow');
    if (appWindow) {
      appWindow.classList.remove('active');
    }
    DesktopDock.render();
    history.pushState({}, 'AIOS', '/desktop');
  },

  /**
   * Refresh Lucide icons
   */
  refreshIcons() {
    if (window.lucide) {
      lucide.createIcons();
    }
  }
};

window.DesktopApps = DesktopApps;
