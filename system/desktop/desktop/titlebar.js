/**
 * AIOS Desktop - Titlebar
 * Electron window titlebar with controls
 */

const DesktopTitlebar = {
  clockInterval: null,

  /**
   * Setup titlebar (Electron only)
   */
  setup() {
    const titlebar = document.getElementById('aosTitlebar');
    if (!titlebar) return;

    // Only show in Electron
    if (window.aios && window.aios.isElectron) {
      titlebar.classList.add('active');

      // Window controls
      document.getElementById('btnMinimize')?.addEventListener('click', () => {
        window.aios.window.minimize();
      });

      document.getElementById('btnMaximize')?.addEventListener('click', () => {
        window.aios.window.maximize();
      });

      document.getElementById('btnClose')?.addEventListener('click', () => {
        window.aios.window.close();
      });

      // Start clock
      this.updateClock();
      this.clockInterval = setInterval(() => this.updateClock(), 1000);

      DesktopApps.refreshIcons();
    }
  },

  /**
   * Update titlebar clock
   */
  updateClock() {
    const clock = document.getElementById('titlebarClock');
    if (clock) {
      const now = new Date();
      const hours = now.getHours().toString().padStart(2, '0');
      const mins = now.getMinutes().toString().padStart(2, '0');
      clock.textContent = `${hours}:${mins}`;
    }
  }
};

window.DesktopTitlebar = DesktopTitlebar;
