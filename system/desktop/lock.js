/**
 * AIOS Lock Screen - Password Only (Simplified)
 */

const isElectron = window.aios !== undefined;
let userSession = null;
let pendingAction = null;

// DOM Elements
const lockAvatar = document.getElementById('lockAvatar');
const lockName = document.getElementById('lockName');
const lockTime = document.getElementById('lockTime');
const lockDate = document.getElementById('lockDate');
const passwordInput = document.getElementById('passwordInput');
const unlockBtn = document.getElementById('unlockBtn');
const lockError = document.getElementById('lockError');

// Action Buttons
const switchProfileBtn = document.getElementById('switchProfileBtn');
const restartBtn = document.getElementById('restartBtn');
const shutdownBtn = document.getElementById('shutdownBtn');

// Confirmation Modal
const confirmModal = document.getElementById('confirmModal');
const confirmTitle = document.getElementById('confirmTitle');
const confirmMessage = document.getElementById('confirmMessage');
const cancelConfirm = document.getElementById('cancelConfirm');
const confirmAction = document.getElementById('confirmAction');

// ============================================
// INITIALIZATION
// ============================================

async function init() {
  console.log('[AIOS Lock] Initializing...');

  if (isElectron) {
    try {
      userSession = await window.aios.auth.getSession();

      if (!userSession || !userSession.token) {
        console.log('[AIOS Lock] No session, redirecting to auth');
        window.location.href = '/auth/';
        return;
      }

      const name = userSession.preferredName || 'User';
      lockName.textContent = name;
      lockAvatar.textContent = name[0].toUpperCase();

    } catch (error) {
      console.error('[AIOS Lock] Session error:', error);
      window.location.href = '/auth/';
      return;
    }
  }

  updateClock();
  setInterval(updateClock, 1000);
  setupEventListeners();
  passwordInput.focus();
}

// ============================================
// CLOCK
// ============================================

function updateClock() {
  const now = new Date();
  const hours = now.getHours().toString().padStart(2, '0');
  const mins = now.getMinutes().toString().padStart(2, '0');
  lockTime.textContent = `${hours}:${mins}`;

  const options = { weekday: 'long', month: 'long', day: 'numeric' };
  lockDate.textContent = now.toLocaleDateString('en-US', options);
}

// ============================================
// UNLOCK
// ============================================

async function attemptUnlock() {
  const password = passwordInput.value;

  if (!password) {
    showError('Enter your password');
    return;
  }

  lockError.textContent = '';
  unlockBtn.disabled = true;

  try {
    const response = await fetch('/api/auth/verify-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: userSession.userId,
        password: password
      })
    });

    const data = await response.json();

    if (!response.ok || !data.valid) {
      throw new Error(data.error || 'Incorrect password');
    }

    console.log('[AIOS Lock] Unlock successful');

    if (isElectron) {
      await window.aios.auth.goToDesktop();
    } else {
      window.location.href = '/desktop/';
    }

  } catch (error) {
    console.error('[AIOS Lock] Unlock failed:', error);
    showError(error.message || 'Incorrect password');
    passwordInput.value = '';
    passwordInput.focus();
  } finally {
    unlockBtn.disabled = false;
  }
}

function showError(message) {
  lockError.textContent = message;
}

// ============================================
// ACTIONS
// ============================================

async function switchProfile() {
  if (isElectron) {
    await window.aios.auth.goToAuth();
  } else {
    window.location.href = '/auth/';
  }
}

function showConfirmModal(action) {
  pendingAction = action;

  if (action === 'restart') {
    confirmTitle.textContent = 'Restart AIOS?';
    confirmMessage.textContent = 'This will restart the system. Your session will be preserved.';
  } else {
    confirmTitle.textContent = 'Shut Down AIOS?';
    confirmMessage.textContent = 'This will close the application and end your session.';
  }

  confirmModal.classList.remove('hidden');
}

function closeConfirmModal() {
  confirmModal.classList.add('hidden');
  pendingAction = null;
}

async function executeConfirmedAction() {
  if (!pendingAction) return;

  if (pendingAction === 'restart') {
    console.log('[AIOS Lock] Restarting...');
    if (isElectron) {
      await window.aios.system.restart();
    } else {
      window.location.reload();
    }
  } else {
    console.log('[AIOS Lock] Shutting down...');
    if (isElectron) {
      await window.aios.auth.clearSession();
      await window.aios.system.shutdown();
    } else {
      window.location.href = '/auth/';
    }
  }
}

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
  unlockBtn.addEventListener('click', attemptUnlock);

  passwordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') attemptUnlock();
  });

  passwordInput.addEventListener('input', () => {
    lockError.textContent = '';
  });

  switchProfileBtn.addEventListener('click', switchProfile);
  restartBtn.addEventListener('click', () => showConfirmModal('restart'));
  shutdownBtn.addEventListener('click', () => showConfirmModal('shutdown'));

  cancelConfirm.addEventListener('click', closeConfirmModal);
  confirmAction.addEventListener('click', executeConfirmedAction);

  confirmModal.addEventListener('click', (e) => {
    if (e.target === confirmModal) closeConfirmModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !confirmModal.classList.contains('hidden')) {
      closeConfirmModal();
    }
  });
}

// ============================================
// INIT
// ============================================

document.addEventListener('DOMContentLoaded', init);
