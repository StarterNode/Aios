/**
 * AIOS Settings - State
 * Global state for settings
 */

const SettingsState = {
  isElectron: window.aios !== undefined,
  userSession: null,
  userProfile: null,
  systemConfig: null,

  reset() {
    this.userSession = null;
    this.userProfile = null;
    this.systemConfig = null;
  },

  // Get display name
  getDisplayName() {
    return this.userSession?.preferredName || 'User';
  },

  // Check if user is admin
  isAdmin() {
    return this.userProfile?.isAdmin || false;
  }
};

window.SettingsState = SettingsState;
