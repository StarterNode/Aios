/**
 * AIOS Desktop - State Management
 * Global state for desktop environment
 */

const DesktopState = {
  // App definitions
  APPS: {
    terminal: {
      id: 'terminal',
      name: 'Terminal',
      description: 'Command Line',
      icon: 'terminal',
      iconBg: 'linear-gradient(135deg, #0d1117, #1a1a2e)',
      path: '/terminal'
    },
    files: {
      id: 'files',
      name: 'Files',
      description: 'File Explorer',
      icon: 'folder',
      iconBg: 'linear-gradient(135deg, #3b82f6, #60a5fa)',
      path: '/files'
    },
    settings: {
      id: 'settings',
      name: 'Settings',
      description: 'System & Profile',
      icon: 'settings',
      iconBg: 'linear-gradient(135deg, #64748b, #94a3b8)',
      path: '/settings'
    }
  },

  // Current state
  currentApp: null,
  user: null,
  userProfile: null,

  // Reset state
  reset() {
    this.currentApp = null;
    this.user = null;
    this.userProfile = null;
  },

  // Get user's apps
  getUserApps() {
    return this.user?.apps || ['terminal', 'files', 'settings'];
  },

  // Get display name
  getDisplayName() {
    return this.user?.preferredName || this.user?.name || 'User';
  }
};

// Export to window for other modules
window.DesktopState = DesktopState;
