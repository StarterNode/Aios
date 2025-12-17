/**
 * AIOS Lock Screen - Actions
 * Switch profile, restart, shutdown
 */

const LockActions = {
  /**
   * Switch to a different profile
   */
  async switchProfile() {
    if (LockState.isElectron) {
      await window.aios.auth.goToAuth();
    } else {
      window.location.href = '/auth/';
    }
  },

  /**
   * Show confirmation modal
   */
  showConfirmModal(action) {
    const confirmModal = document.getElementById('confirmModal');
    const confirmTitle = document.getElementById('confirmTitle');
    const confirmMessage = document.getElementById('confirmMessage');

    LockState.pendingAction = action;

    if (action === 'restart') {
      if (confirmTitle) confirmTitle.textContent = 'Restart AIOS?';
      if (confirmMessage) confirmMessage.textContent = 'This will restart the system. Your session will be preserved.';
    } else {
      if (confirmTitle) confirmTitle.textContent = 'Shut Down AIOS?';
      if (confirmMessage) confirmMessage.textContent = 'This will close the application and end your session.';
    }

    if (confirmModal) confirmModal.classList.remove('hidden');
  },

  /**
   * Close confirmation modal
   */
  closeConfirmModal() {
    const confirmModal = document.getElementById('confirmModal');
    if (confirmModal) confirmModal.classList.add('hidden');
    LockState.pendingAction = null;
  },

  /**
   * Execute the confirmed action
   */
  async executeConfirmedAction() {
    if (!LockState.pendingAction) return;

    if (LockState.pendingAction === 'restart') {
      console.log('[AIOS Lock] Restarting...');
      if (LockState.isElectron) {
        await window.aios.system.restart();
      } else {
        window.location.reload();
      }
    } else {
      console.log('[AIOS Lock] Shutting down...');
      if (LockState.isElectron) {
        await window.aios.auth.clearSession();
        await window.aios.system.shutdown();
      } else {
        window.location.href = '/auth/';
      }
    }
  }
};

window.LockActions = LockActions;
