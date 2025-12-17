/**
 * AIOS Component - Window Controls
 * Minimize, maximize, close buttons for Electron
 */

const WindowControlsComponent = {
  /**
   * Render window controls HTML
   */
  render(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = `
      <div class="window-controls">
        <button class="window-btn minimize" onclick="WindowControlsComponent.minimize()">
          <svg viewBox="0 0 12 12"><line x1="1" y1="6" x2="11" y2="6"/></svg>
        </button>
        <button class="window-btn maximize" onclick="WindowControlsComponent.maximize()">
          <svg viewBox="0 0 12 12"><rect x="1.5" y="1.5" width="9" height="9" rx="1.5"/></svg>
        </button>
        <button class="window-btn close" onclick="WindowControlsComponent.close()">
          <svg viewBox="0 0 12 12"><line x1="2" y1="2" x2="10" y2="10"/><line x1="10" y1="2" x2="2" y2="10"/></svg>
        </button>
      </div>
    `;
  },

  minimize() {
    window.aios?.window.minimize();
  },

  maximize() {
    window.aios?.window.maximize();
  },

  close() {
    window.aios?.window.close();
  }
};

window.WindowControlsComponent = WindowControlsComponent;
