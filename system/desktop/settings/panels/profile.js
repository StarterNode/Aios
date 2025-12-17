/**
 * AIOS Settings - Profile Panel
 * User profile display
 */

const SettingsPanelProfile = {
  /**
   * Render profile panel
   */
  render() {
    const name = SettingsState.getDisplayName();
    const email = SettingsState.userSession?.email || '--';

    const profileAvatar = document.getElementById('profileAvatar');
    const profileName = document.getElementById('profileName');
    const profileEmail = document.getElementById('profileEmail');
    const profileRole = document.getElementById('profileRole');
    const displayNameInput = document.getElementById('displayNameInput');
    const emailValue = document.getElementById('emailValue');

    if (profileAvatar) profileAvatar.textContent = name[0].toUpperCase();
    if (profileName) profileName.textContent = name;
    if (profileEmail) profileEmail.textContent = email;
    if (profileRole) profileRole.textContent = SettingsState.isAdmin() ? 'Admin' : 'Tenant';
    if (displayNameInput) displayNameInput.value = name;
    if (emailValue) emailValue.textContent = email;
  }
};

window.SettingsPanelProfile = SettingsPanelProfile;
