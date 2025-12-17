/**
 * AIOS Settings - Main Entry Point
 * Initializes all settings modules
 */

const Settings = {
  /**
   * Initialize settings
   */
  async init() {
    console.log('[AIOS Settings] Initializing...');

    // Get session from Electron if available
    if (SettingsState.isElectron && window.aios.auth) {
      try {
        SettingsState.userSession = await window.aios.auth.getSession();
      } catch (e) {
        console.log('[AIOS Settings] No Electron session');
      }
    }

    // Load all data
    await SettingsData.loadAll();

    // Setup UI
    SettingsNavigation.setup();
    SettingsNavigation.setupBackButton();
    SettingsClock.start();

    // Render panels
    SettingsPanelSystem.render();
    SettingsPanelProfile.render();
    SettingsPanelStorage.render();
    SettingsPanelAbout.render();

    // Initialize Lucide icons
    if (window.lucide) {
      lucide.createIcons();
    }

    console.log('[AIOS Settings] Ready');
  }
};

// Initialize on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => Settings.init());
} else {
  Settings.init();
}

window.Settings = Settings;
