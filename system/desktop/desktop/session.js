/**
 * AIOS Desktop - Session Management
 * Handles user session and profile loading
 */

const DesktopSession = {
  isElectron: window.aios !== undefined,

  /**
   * Initialize session - load user data from Electron or API
   */
  async init() {
    console.log('[AIOS Desktop] Loading session...');

    let userId = null;

    // Get session from Electron if available
    if (this.isElectron && window.aios.auth) {
      try {
        const session = await window.aios.auth.getSession();
        userId = session?.userId;

        if (session?.preferredName) {
          DesktopState.user = {
            name: session.preferredName,
            preferredName: session.preferredName,
            email: session.email,
            apps: ['terminal', 'files', 'settings']
          };
        }
      } catch (e) {
        console.log('[AIOS Desktop] No Electron session');
      }
    }

    // Fetch full user data with profile from server
    if (userId) {
      await this.loadUserProfile(userId);
    }

    // Fallback to default if still no user
    if (!DesktopState.user) {
      await this.loadDefaultUser(userId);
    }

    return DesktopState.user;
  },

  /**
   * Load user profile from server
   */
  async loadUserProfile(userId) {
    try {
      const response = await fetch(`/api/auth/me/${userId}`);
      const data = await response.json();

      if (data.success) {
        DesktopState.user = {
          name: data.user.name,
          preferredName: data.user.preferredName || data.user.name,
          email: data.user.email,
          apps: ['terminal', 'files', 'settings']
        };
        DesktopState.userProfile = data.profile;
        console.log('[AIOS Desktop] Profile loaded:', data.profile);
      }
    } catch (error) {
      console.log('[AIOS Desktop] Failed to fetch profile:', error);
    }
  },

  /**
   * Load default user data
   */
  async loadDefaultUser(userId) {
    try {
      const url = userId ? `/api/user?userId=${userId}` : '/api/user';
      const response = await fetch(url);
      DesktopState.user = await response.json();
    } catch (error) {
      console.log('[AIOS Desktop] Using default user');
      DesktopState.user = {
        name: 'User',
        preferredName: 'User',
        apps: ['terminal', 'files', 'settings']
      };
    }
  }
};

window.DesktopSession = DesktopSession;
