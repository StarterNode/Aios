/**
 * AIOS Desktop - Browser
 * Embedded browser toolbar and controls
 */

const DesktopBrowser = {
  /**
   * Show browser toolbar
   */
  showToolbar() {
    const toolbar = document.getElementById('browserToolbar');
    const main = document.querySelector('.desktop-main');

    if (toolbar) {
      toolbar.classList.add('active');
      if (main) main.style.display = 'none';
      DesktopApps.refreshIcons();
    }
  },

  /**
   * Hide browser toolbar
   */
  hideToolbar() {
    const toolbar = document.getElementById('browserToolbar');
    const main = document.querySelector('.desktop-main');

    if (toolbar) {
      toolbar.classList.remove('active');
      if (main) main.style.display = '';
    }
  },

  /**
   * Close browser
   */
  async close() {
    if (window.aios && window.aios.isElectron) {
      await window.aios.browser.close();
    }
    this.hideToolbar();
    DesktopState.currentApp = null;
    DesktopDock.render();
  },

  /**
   * Navigate browser to URL
   */
  async navigate(url) {
    if (window.aios && window.aios.isElectron) {
      if (!url.startsWith('http')) {
        url = 'https://' + url;
      }
      await window.aios.browser.navigate(url);
    }
  },

  /**
   * Setup browser toolbar events
   */
  setup() {
    const closeBtn = document.getElementById('browserClose');
    const urlInput = document.getElementById('browserUrl');

    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.close());
    }

    if (urlInput) {
      urlInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          this.navigate(urlInput.value);
        }
      });
    }
  }
};

window.DesktopBrowser = DesktopBrowser;
