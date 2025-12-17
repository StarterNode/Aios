/**
 * AIOS Lock Screen - State
 * Global state for lock screen
 */

const LockState = {
  isElectron: window.aios !== undefined,
  userSession: null,
  pendingAction: null,

  reset() {
    this.userSession = null;
    this.pendingAction = null;
  }
};

window.LockState = LockState;
