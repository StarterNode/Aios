/**
 * AIOS Lock Screen - Main Entry Point
 * Initializes all lock screen modules
 */

const Lock = {
  /**
   * Initialize lock screen
   */
  async init() {
    console.log('[AIOS Lock] Initializing...');

    // Load session
    if (LockState.isElectron) {
      try {
        LockState.userSession = await window.aios.auth.getSession();

        if (!LockState.userSession || !LockState.userSession.token) {
          console.log('[AIOS Lock] No session, redirecting to auth');
          window.location.href = '/auth/';
          return;
        }

        // Update UI with user info
        const name = LockState.userSession.preferredName || 'User';
        const lockName = document.getElementById('lockName');
        const lockAvatar = document.getElementById('lockAvatar');

        if (lockName) lockName.textContent = name;
        if (lockAvatar) lockAvatar.textContent = name[0].toUpperCase();

      } catch (error) {
        console.error('[AIOS Lock] Session error:', error);
        window.location.href = '/auth/';
        return;
      }
    }

    // Start clock
    LockClock.start();

    // Setup event listeners
    this.setupEventListeners();

    // Focus password input
    const passwordInput = document.getElementById('passwordInput');
    if (passwordInput) passwordInput.focus();

    console.log('[AIOS Lock] Ready');
  },

  /**
   * Setup all event listeners
   */
  setupEventListeners() {
    const unlockBtn = document.getElementById('unlockBtn');
    const passwordInput = document.getElementById('passwordInput');
    const switchProfileBtn = document.getElementById('switchProfileBtn');
    const restartBtn = document.getElementById('restartBtn');
    const shutdownBtn = document.getElementById('shutdownBtn');
    const cancelConfirm = document.getElementById('cancelConfirm');
    const confirmAction = document.getElementById('confirmAction');
    const confirmModal = document.getElementById('confirmModal');

    // Unlock
    if (unlockBtn) {
      unlockBtn.addEventListener('click', () => LockUnlock.attempt());
    }

    if (passwordInput) {
      passwordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') LockUnlock.attempt();
      });

      passwordInput.addEventListener('input', () => {
        LockUnlock.clearError();
      });
    }

    // Actions
    if (switchProfileBtn) {
      switchProfileBtn.addEventListener('click', () => LockActions.switchProfile());
    }

    if (restartBtn) {
      restartBtn.addEventListener('click', () => LockActions.showConfirmModal('restart'));
    }

    if (shutdownBtn) {
      shutdownBtn.addEventListener('click', () => LockActions.showConfirmModal('shutdown'));
    }

    // Modal
    if (cancelConfirm) {
      cancelConfirm.addEventListener('click', () => LockActions.closeConfirmModal());
    }

    if (confirmAction) {
      confirmAction.addEventListener('click', () => LockActions.executeConfirmedAction());
    }

    if (confirmModal) {
      confirmModal.addEventListener('click', (e) => {
        if (e.target === confirmModal) LockActions.closeConfirmModal();
      });
    }

    // Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && confirmModal && !confirmModal.classList.contains('hidden')) {
        LockActions.closeConfirmModal();
      }
    });
  }
};

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => Lock.init());

window.Lock = Lock;
