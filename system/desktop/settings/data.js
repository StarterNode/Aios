/**
 * AIOS Settings - Data Loading
 * Loads user and system data
 */

const SettingsData = {
  /**
   * Load all data
   */
  async loadAll() {
    await this.loadUserData();
    await this.loadSystemConfig();
  },

  /**
   * Load user data and profile
   */
  async loadUserData() {
    try {
      if (!SettingsState.userSession?.userId) {
        console.log('[AIOS Settings] No user session');
        return;
      }

      const response = await fetch(`/api/auth/me/${SettingsState.userSession.userId}`);
      const data = await response.json();

      if (data.success) {
        SettingsState.userProfile = data.profile;

        // Update topbar user
        const userName = data.user.preferredName || data.user.name || 'User';
        const topbarUserName = document.getElementById('topbarUserName');
        const topbarAvatar = document.getElementById('topbarAvatar');

        if (topbarUserName) topbarUserName.textContent = userName;
        if (topbarAvatar) topbarAvatar.textContent = userName[0].toUpperCase();
      }
    } catch (error) {
      console.error('[AIOS Settings] Failed to load user data:', error);
    }
  },

  /**
   * Load system configuration
   */
  async loadSystemConfig() {
    try {
      const response = await fetch('/api/auth/system/config');
      const data = await response.json();

      if (data.success && data.initialized) {
        SettingsState.systemConfig = data.config;
      }
    } catch (error) {
      console.error('[AIOS Settings] Failed to load system config:', error);
    }
  }
};

window.SettingsData = SettingsData;
