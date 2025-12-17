/**
 * AIOS Component - Titlebar
 * Reusable Electron titlebar component
 */

const TitlebarComponent = {
  /**
   * Render titlebar HTML
   */
  render(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
      <div class="aos-titlebar" id="aosTitlebar">
        <div class="titlebar-left">
          <img src="/assets/logo.png" alt="AOS" class="titlebar-logo">
          <span class="titlebar-brand">Agentic OS</span>
        </div>
        <div class="titlebar-center">
          <span class="titlebar-clock" id="titlebarClock">--:--</span>
        </div>
        <div class="titlebar-right">
          <div class="titlebar-status">
            <i data-lucide="wifi" class="sn-icon sn-icon--sm"></i>
            <i data-lucide="battery-full" class="sn-icon sn-icon--sm"></i>
          </div>
          <div class="titlebar-controls">
            <button class="titlebar-btn" id="btnMinimize" title="Minimize">
              <i data-lucide="minus" class="sn-icon sn-icon--sm"></i>
            </button>
            <button class="titlebar-btn" id="btnMaximize" title="Maximize">
              <i data-lucide="square" class="sn-icon sn-icon--sm"></i>
            </button>
            <button class="titlebar-btn titlebar-btn-close" id="btnClose" title="Close">
              <i data-lucide="x" class="sn-icon sn-icon--sm"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  },

  /**
   * Initialize titlebar functionality
   */
  init() {
    const titlebar = document.getElementById('aosTitlebar');
    if (!titlebar) return;

    // Only enable in Electron
    if (window.aios && window.aios.isElectron) {
      titlebar.classList.add('active');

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
      setInterval(() => this.updateClock(), 1000);

      // Refresh icons
      if (window.lucide) lucide.createIcons();
    }
  },

  /**
   * Update clock display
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

window.TitlebarComponent = TitlebarComponent;
