/**
 * AIOS Settings - Navigation
 * Sidebar navigation and panel switching
 */

const SettingsNavigation = {
  /**
   * Setup sidebar navigation
   */
  setup() {
    const sidebarItems = document.querySelectorAll('.sidebar-item');

    sidebarItems.forEach(item => {
      item.addEventListener('click', () => {
        const panelId = item.dataset.panel;
        if (!panelId) return;

        // Update active state
        sidebarItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');

        // Show panel
        document.querySelectorAll('.settings-panel').forEach(p => p.classList.remove('active'));
        const panel = document.getElementById(`panel-${panelId}`);
        if (panel) {
          panel.classList.add('active');
          // Refresh icons for the new panel
          if (window.lucide) lucide.createIcons();
        }
      });
    });
  },

  /**
   * Setup back button
   */
  setupBackButton() {
    const backBtn = document.getElementById('backBtn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        if (window.aios && window.aios.auth) {
          window.aios.auth.goToDesktop();
        } else {
          window.location.href = '/desktop/';
        }
      });
    }
  }
};

window.SettingsNavigation = SettingsNavigation;
