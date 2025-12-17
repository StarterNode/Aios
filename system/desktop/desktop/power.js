/**
 * AIOS Desktop - Power Menu
 * Handles power options: Lock, Restart, Shutdown, Recovery Mode
 */

const DesktopPower = {
  dropdown: null,
  btn: null,
  isOpen: false,

  /**
   * Initialize power menu
   */
  init() {
    this.dropdown = document.getElementById('powerDropdown');
    this.btn = document.getElementById('powerBtn');

    if (!this.dropdown || !this.btn) return;

    // Toggle dropdown
    this.btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggle();
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!this.dropdown.contains(e.target) && !this.btn.contains(e.target)) {
        this.close();
      }
    });

    // Setup action buttons
    this.setupActions();
  },

  /**
   * Setup power action buttons
   */
  setupActions() {
    // Lock
    document.getElementById('powerLockBtn')?.addEventListener('click', () => {
      this.close();
      this.lock();
    });

    // Restart
    document.getElementById('powerRestartBtn')?.addEventListener('click', () => {
      this.close();
      this.restart();
    });

    // Shutdown
    document.getElementById('powerShutdownBtn')?.addEventListener('click', () => {
      this.close();
      this.shutdown();
    });

    // Recovery Mode
    document.getElementById('powerRecoveryBtn')?.addEventListener('click', () => {
      this.close();
      this.recovery();
    });
  },

  /**
   * Toggle dropdown
   */
  toggle() {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  },

  /**
   * Open dropdown
   */
  open() {
    this.dropdown.classList.add('active');
    this.btn.classList.add('active');
    this.isOpen = true;
  },

  /**
   * Close dropdown
   */
  close() {
    this.dropdown.classList.remove('active');
    this.btn.classList.remove('active');
    this.isOpen = false;
  },

  /**
   * Lock the screen
   */
  lock() {
    console.log('[AIOS] Locking screen...');
    window.location.href = '/lock';
  },

  /**
   * Restart the system
   */
  restart() {
    console.log('[AIOS] Restarting...');
    // Show restart animation then redirect
    this.showPowerAnimation('Restarting...', () => {
      window.location.href = '/splash';
    });
  },

  /**
   * Shutdown the system
   */
  shutdown() {
    console.log('[AIOS] Shutting down...');
    this.showPowerAnimation('Shutting Down...', () => {
      // In Electron, we could close the window
      if (window.aios && window.aios.isElectron) {
        window.close();
      } else {
        // In browser, just show a dark screen
        document.body.innerHTML = `
          <div style="
            position: fixed;
            inset: 0;
            background: #000;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-direction: column;
            gap: 20px;
            color: #333;
          ">
            <div style="font-size: 14px;">System powered off. Close this window.</div>
          </div>
        `;
      }
    });
  },

  /**
   * Boot into recovery mode
   */
  recovery() {
    console.log('[AIOS] Booting into recovery mode...');
    this.showPowerAnimation('Entering Recovery Mode...', () => {
      window.location.href = '/recovery';
    });
  },

  /**
   * Show power animation overlay
   */
  showPowerAnimation(message, callback) {
    const overlay = document.createElement('div');
    overlay.className = 'power-overlay';
    overlay.innerHTML = `
      <div class="power-animation">
        <div class="power-spinner"></div>
        <div class="power-message">${message}</div>
      </div>
    `;
    document.body.appendChild(overlay);

    // Trigger animation
    requestAnimationFrame(() => {
      overlay.classList.add('active');
    });

    // Execute callback after animation
    setTimeout(() => {
      if (callback) callback();
    }, 1500);
  }
};

// Export to window
window.DesktopPower = DesktopPower;
