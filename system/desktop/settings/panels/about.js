/**
 * AIOS Settings - About Panel
 * About AIOS info
 */

const SettingsPanelAbout = {
  /**
   * Render about panel
   */
  render() {
    const version = SettingsState.systemConfig?.version || '1.3.0';
    const aboutVersion = document.getElementById('aboutVersion');
    if (aboutVersion) aboutVersion.textContent = `v${version}`;
  }
};

window.SettingsPanelAbout = SettingsPanelAbout;
