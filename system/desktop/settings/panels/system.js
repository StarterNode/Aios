/**
 * AIOS Settings - System Panel
 * System configuration display
 */

const SettingsPanelSystem = {
  /**
   * Render system panel
   */
  render() {
    // Drive name (preferredName for admin)
    const driveName = SettingsState.userProfile?.driveName ||
                      SettingsState.userSession?.preferredName || 'AIOS';
    const driveNameEl = document.getElementById('driveName');
    if (driveNameEl) driveNameEl.textContent = driveName;

    // Drive path
    const drivePath = SettingsState.userProfile?.homePath || `/aios/${driveName}`;
    const drivePathEl = document.getElementById('drivePath');
    if (drivePathEl) drivePathEl.textContent = drivePath;

    // Role
    const role = SettingsState.isAdmin() ? 'Admin' : 'Tenant';
    const driveRoleEl = document.getElementById('driveRole');
    if (driveRoleEl) driveRoleEl.textContent = role;

    // Instance name
    const instanceName = SettingsState.systemConfig?.instanceName || 'AIOS ONE';
    const instanceNameEl = document.getElementById('instanceName');
    const instanceNameInputEl = document.getElementById('instanceNameInput');
    if (instanceNameEl) instanceNameEl.textContent = instanceName;
    if (instanceNameInputEl) instanceNameInputEl.value = instanceName;

    // Version
    const version = SettingsState.systemConfig?.version || '1.3.0';
    const versionEl = document.getElementById('versionValue');
    if (versionEl) versionEl.textContent = version;

    // Initialized date
    if (SettingsState.systemConfig?.initializedAt) {
      const date = new Date(SettingsState.systemConfig.initializedAt);
      const initializedEl = document.getElementById('initializedValue');
      if (initializedEl) {
        initializedEl.textContent = date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      }
    }
  }
};

window.SettingsPanelSystem = SettingsPanelSystem;
