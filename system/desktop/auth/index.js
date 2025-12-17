/**
 * AIOS Auth - Main Entry Point
 *
 * This file initializes the auth system and loads all modules.
 * Modules are loaded via script tags in auth.html in this order:
 * 1. state.js - State management
 * 2. navigation.js - Step navigation
 * 3. helpers.js - Helper functions
 * 4. admin-flow.js - Admin setup flow
 * 5. tenant-flow.js - Tenant registration flow
 * 6. login.js - Login flow
 * 7. index.js - This file (initialization)
 */

const AuthInit = {
  async init() {
    console.log('[AIOS Auth] Initializing...');

    // Initialize navigation
    AuthNav.init();

    // Check if already authenticated
    if (AuthState.isElectron) {
      try {
        const authenticated = await window.aios.auth.isAuthenticated();
        if (authenticated) {
          console.log('[AIOS Auth] Already authenticated, going to desktop');
          await window.aios.auth.goToDesktop();
          return;
        }
      } catch (e) {
        console.log('[AIOS Auth] Auth check failed:', e);
      }
    }

    // Check if this is first boot
    try {
      const response = await fetch(`${AuthState.API_BASE}/api/auth/system/first-boot`);
      const data = await response.json();
      AuthState.isFirstBoot = data.isFirstBoot;
      console.log('[AIOS Auth] First boot:', AuthState.isFirstBoot);
    } catch (error) {
      console.log('[AIOS Auth] First boot check failed, assuming true');
      AuthState.isFirstBoot = true;
    }

    // Show appropriate flow
    if (AuthState.isFirstBoot) {
      document.querySelector('.tenant-only')?.classList.add('hidden');
      AuthNav.showStep('admin-1');
    } else {
      AuthNav.showStep(1);
    }

    // Setup all flows
    AdminFlow.setup();
    TenantFlow.setup();
    LoginFlow.setup();
    AuthHelpers.setupAutoFill();
    AuthHelpers.setupEnterKey();
    AuthHelpers.setupPasswordToggles();
  }
};

// Start when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  AuthInit.init();
});

// Make available globally
window.AuthInit = AuthInit;
