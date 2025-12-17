/**
 * AIOS Lock Screen - Unlock
 * Password verification and unlock logic
 */

const LockUnlock = {
  /**
   * Attempt to unlock with password
   */
  async attempt() {
    const passwordInput = document.getElementById('passwordInput');
    const unlockBtn = document.getElementById('unlockBtn');
    const password = passwordInput?.value;

    if (!password) {
      this.showError('Enter your password');
      return;
    }

    this.clearError();
    if (unlockBtn) unlockBtn.disabled = true;

    try {
      const response = await fetch('/api/auth/verify-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: LockState.userSession.userId,
          password: password
        })
      });

      const data = await response.json();

      if (!response.ok || !data.valid) {
        throw new Error(data.error || 'Incorrect password');
      }

      console.log('[AIOS Lock] Unlock successful');

      if (LockState.isElectron) {
        await window.aios.auth.goToDesktop();
      } else {
        window.location.href = '/desktop/';
      }

    } catch (error) {
      console.error('[AIOS Lock] Unlock failed:', error);
      this.showError(error.message || 'Incorrect password');
      if (passwordInput) {
        passwordInput.value = '';
        passwordInput.focus();
      }
    } finally {
      if (unlockBtn) unlockBtn.disabled = false;
    }
  },

  /**
   * Show error message
   */
  showError(message) {
    const lockError = document.getElementById('lockError');
    if (lockError) lockError.textContent = message;
  },

  /**
   * Clear error message
   */
  clearError() {
    const lockError = document.getElementById('lockError');
    if (lockError) lockError.textContent = '';
  }
};

window.LockUnlock = LockUnlock;
