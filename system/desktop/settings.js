/**
 * AIOS Settings
 * System configuration and profile management
 */

// State
let userSession = null;
let userProfile = null;
let systemConfig = null;

// Initialize
async function init() {
  console.log('[AIOS Settings] Initializing...');

  // Get session from Electron if available
  if (window.aios && window.aios.auth) {
    try {
      userSession = await window.aios.auth.getSession();
    } catch (e) {
      console.log('[AIOS Settings] No Electron session');
    }
  }

  // Fetch user and profile data
  await loadUserData();
  await loadSystemConfig();

  // Setup UI
  setupNavigation();
  setupClock();
  setupBackButton();

  // Render panels
  renderSystemPanel();
  renderProfilePanel();
  renderStoragePanel();
  renderAboutPanel();

  // Initialize Lucide icons
  if (window.lucide) {
    lucide.createIcons();
  }

  console.log('[AIOS Settings] Ready');
}

// ============================================
// DATA LOADING
// ============================================

async function loadUserData() {
  try {
    if (!userSession?.userId) {
      console.log('[AIOS Settings] No user session');
      return;
    }

    const response = await fetch(`/api/auth/me/${userSession.userId}`);
    const data = await response.json();

    if (data.success) {
      userProfile = data.profile;

      // Update topbar user
      const userName = data.user.preferredName || data.user.name || 'User';
      document.getElementById('topbarUserName').textContent = userName;
      document.getElementById('topbarAvatar').textContent = userName[0].toUpperCase();
    }
  } catch (error) {
    console.error('[AIOS Settings] Failed to load user data:', error);
  }
}

async function loadSystemConfig() {
  try {
    const response = await fetch('/api/auth/system/config');
    const data = await response.json();

    if (data.success && data.initialized) {
      systemConfig = data.config;
    }
  } catch (error) {
    console.error('[AIOS Settings] Failed to load system config:', error);
  }
}

// ============================================
// UI SETUP
// ============================================

function setupNavigation() {
  const sidebarItems = document.querySelectorAll('.sidebar-item');

  sidebarItems.forEach(item => {
    item.addEventListener('click', () => {
      const panelId = item.dataset.panel;
      if (!panelId) return;

      // Update active state
      sidebarItems.forEach(i => i.classList.remove('active'));
      item.classList.add('active');

      // Show panel
      document.querySelectorAll('.settings-panel').forEach(p => p.classList.remove('active'));
      const panel = document.getElementById(`panel-${panelId}`);
      if (panel) {
        panel.classList.add('active');
        // Refresh icons for the new panel
        if (window.lucide) lucide.createIcons();
      }
    });
  });
}

function setupClock() {
  function updateClock() {
    const clock = document.getElementById('topbarClock');
    if (clock) {
      const now = new Date();
      const hours = now.getHours().toString().padStart(2, '0');
      const mins = now.getMinutes().toString().padStart(2, '0');
      clock.textContent = `${hours}:${mins}`;
    }
  }

  updateClock();
  setInterval(updateClock, 1000);
}

function setupBackButton() {
  const backBtn = document.getElementById('backBtn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      if (window.aios && window.aios.auth) {
        window.aios.auth.goToDesktop();
      } else {
        window.location.href = '/desktop/';
      }
    });
  }
}

// ============================================
// PANEL RENDERING
// ============================================

function renderSystemPanel() {
  // Drive name (preferredName for admin)
  const driveName = userProfile?.driveName || userSession?.preferredName || 'AIOS';
  document.getElementById('driveName').textContent = driveName;

  // Drive path
  const drivePath = userProfile?.homePath || `/aios/${driveName}`;
  document.getElementById('drivePath').textContent = drivePath;

  // Role
  const role = userProfile?.isAdmin ? 'Admin' : 'Tenant';
  document.getElementById('driveRole').textContent = role;

  // Instance name
  const instanceName = systemConfig?.instanceName || 'AIOS ONE';
  document.getElementById('instanceName').textContent = instanceName;
  document.getElementById('instanceNameInput').value = instanceName;

  // Version
  const version = systemConfig?.version || '1.3.0';
  document.getElementById('versionValue').textContent = version;

  // Initialized date
  if (systemConfig?.initializedAt) {
    const date = new Date(systemConfig.initializedAt);
    document.getElementById('initializedValue').textContent = date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}

function renderProfilePanel() {
  const name = userSession?.preferredName || 'User';
  const email = userSession?.email || '--';

  document.getElementById('profileAvatar').textContent = name[0].toUpperCase();
  document.getElementById('profileName').textContent = name;
  document.getElementById('profileEmail').textContent = email;
  document.getElementById('profileRole').textContent = userProfile?.isAdmin ? 'Admin' : 'Tenant';

  document.getElementById('displayNameInput').value = name;
  document.getElementById('emailValue').textContent = email;
  // Phone would come from user data
}

function renderStoragePanel() {
  const quota = userProfile?.storageQuota || 0;
  const used = userProfile?.storageUsed || 0;

  // Format bytes
  const formatBytes = (bytes) => {
    if (bytes === 0) return 'Unlimited';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  document.getElementById('storageUsed').textContent = formatBytes(used);
  document.getElementById('storageTotal').textContent = quota === 0 ? 'Unlimited' : formatBytes(quota);
  document.getElementById('storageAvailable').textContent = quota === 0 ? 'Unlimited' : formatBytes(quota - used);

  // Update ring
  const percent = quota === 0 ? 0 : Math.round((used / quota) * 100);
  document.getElementById('storagePercent').textContent = `${percent}%`;

  // Animate ring (283 is circumference of r=45 circle)
  const ring = document.getElementById('storageRing');
  if (ring) {
    const offset = 283 - (283 * percent / 100);
    ring.style.strokeDashoffset = offset;
    ring.style.stroke = 'var(--primary-600)';
  }

  // Render folder list
  const folderList = document.getElementById('folderList');
  const folders = ['Documents', 'Downloads', 'Desktop', 'Pictures', 'Projects'];

  folderList.innerHTML = folders.map(folder => `
    <div class="folder-item">
      <i data-lucide="folder" class="icon"></i>
      <span>${folder}</span>
    </div>
  `).join('');

  if (window.lucide) lucide.createIcons();
}

function renderAboutPanel() {
  const version = systemConfig?.version || '1.3.0';
  document.getElementById('aboutVersion').textContent = `v${version}`;
}

// ============================================
// INIT
// ============================================

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
