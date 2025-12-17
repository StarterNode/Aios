/**
 * AIOS Desktop - Main Entry Point
 * Initializes all desktop modules
 */

const Desktop = {
  /**
   * Initialize desktop environment
   */
  async init() {
    console.log('[AIOS Desktop] Initializing...');

    // Load session and user data
    await DesktopSession.init();

    // Initialize window manager
    WindowManager.init();

    // Render UI components
    DesktopHeader.render();
    DesktopApps.renderGrid();
    DesktopDock.render();
    DesktopActivity.render();

    // Setup interactions
    DesktopBrowser.setup();
    DesktopTitlebar.setup();
    DesktopHeader.setupMenu();
    DesktopPower.init();

    // Handle browser back/forward
    window.onpopstate = (event) => {
      if (event.state && event.state.app) {
        DesktopApps.launch(event.state.app);
      } else {
        DesktopApps.close();
      }
    };

    console.log('[AIOS Desktop] Ready');
  }
};

// Initialize on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => Desktop.init());
} else {
  Desktop.init();
}

window.Desktop = Desktop;
