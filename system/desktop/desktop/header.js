/**
 * AIOS Desktop - Header
 * Top header with user info and menu
 */

const DesktopHeader = {
  /**
   * Render the header
   */
  render() {
    const nameEl = document.getElementById('userName');
    const avatarEl = document.getElementById('userAvatar');
    const dropdownName = document.getElementById('dropdownName');
    const dropdownEmail = document.getElementById('dropdownEmail');

    const displayName = DesktopState.getDisplayName();

    if (nameEl) nameEl.textContent = displayName;
    if (avatarEl) avatarEl.textContent = displayName[0].toUpperCase();
    if (dropdownName) dropdownName.textContent = displayName;
    if (dropdownEmail) dropdownEmail.textContent = DesktopState.user?.email || '';
  },

  /**
   * Setup user menu dropdown
   */
  setupMenu() {
    const menuBtn = document.getElementById('userMenuBtn');
    const dropdown = document.getElementById('userDropdown');
    const logoutBtn = document.getElementById('logoutBtn');
    const lockBtn = document.getElementById('lockBtn');
    const settingsBtn = document.getElementById('settingsBtn');
    const accountBtn = document.getElementById('accountBtn');

    if (menuBtn && dropdown) {
      menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('active');
        DesktopApps.refreshIcons();
      });

      document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target) && !menuBtn.contains(e.target)) {
          dropdown.classList.remove('active');
        }
      });
    }

    // Lock Screen
    if (lockBtn) {
      lockBtn.addEventListener('click', async () => {
        console.log('[AIOS Desktop] Locking screen...');
        dropdown.classList.remove('active');

        if (window.aios && window.aios.auth) {
          await window.aios.auth.goToLock();
        } else {
          window.location.href = '/lock/';
        }
      });
    }

    // Logout
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        console.log('[AIOS Desktop] Logging out...');
        dropdown.classList.remove('active');

        if (window.aios && window.aios.auth) {
          await window.aios.auth.goToAuth();
        } else {
          window.location.href = '/auth/';
        }
      });
    }

    // Settings
    if (settingsBtn) {
      settingsBtn.addEventListener('click', () => {
        dropdown.classList.remove('active');
        DesktopApps.launch('settings');
      });
    }

    // Account
    if (accountBtn) {
      accountBtn.addEventListener('click', () => {
        dropdown.classList.remove('active');
        DesktopApps.launch('settings');
      });
    }
  }
};

window.DesktopHeader = DesktopHeader;
