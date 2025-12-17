/**
 * AIOS Desktop - Dock
 * Bottom dock with quick app access
 */

const DesktopDock = {
  /**
   * Render the dock
   */
  render() {
    const dock = document.getElementById('dock');
    if (!dock) return;

    dock.innerHTML = '';
    const userApps = DesktopState.getUserApps();

    userApps.forEach(appId => {
      const app = DesktopState.APPS[appId];
      if (app) {
        const item = document.createElement('div');
        item.className = 'dock-item' + (DesktopState.currentApp === appId ? ' active' : '');
        item.style.background = app.iconBg;

        item.innerHTML = app.iconImage
          ? `<img src="${app.iconImage}" alt="${app.name}" class="dock-icon-img">`
          : `<i data-lucide="${app.icon}" class="sn-icon"></i>`;

        item.onclick = () => DesktopApps.launch(appId);
        item.title = app.name;
        dock.appendChild(item);
      }
    });

    // Refresh icons
    if (window.lucide) {
      lucide.createIcons();
    }
  }
};

window.DesktopDock = DesktopDock;
