/**
 * StarterNode OS - Desktop
 *
 * The main desktop interface with app launcher and dock.
 */

// App Definitions
// icon: Lucide icon name OR null for image-based icons
// iconImage: path to image (used when icon is null)
const APPS = {
  files: {
    id: 'files',
    name: 'Files',
    description: 'Your Drive',
    icon: 'hard-drive',
    iconBg: 'linear-gradient(135deg, #3b82f6, #60a5fa)',
    path: '/files'
  },
  browser: {
    id: 'browser',
    name: 'Browser',
    description: 'Brave Web3',
    icon: 'globe',  // Lucide icon
    iconBg: 'linear-gradient(135deg, #FB542B, #FF7654)',  // Brave orange
    path: null,  // Native app - no path
    native: true,  // Launches native app
    launchApi: '/api/browser/launch'
  },
  settings: {
    id: 'settings',
    name: 'Settings',
    description: 'System & Profile',
    icon: 'settings',  // Lucide icon name
    iconBg: 'linear-gradient(135deg, #64748b, #94a3b8)',
    path: '/settings'
  }
  // Future apps will be added here
};

// State
let currentApp = null;
let user = null;
let userProfile = null;

// Initialize
async function init() {
  console.log('[StarterNode Desktop] Initializing...');

  // Get session from Electron if available
  let userId = null;
  if (window.aios && window.aios.auth) {
    try {
      const session = await window.aios.auth.getSession();
      userId = session?.userId;
      // Use session data directly if available
      if (session?.preferredName) {
        user = {
          name: session.preferredName,
          preferredName: session.preferredName,
          email: session.email,
          apps: ['files', 'browser', 'settings']
        };
      }
    } catch (e) {
      console.log('[StarterNode Desktop] No Electron session');
    }
  }

  // Fetch full user data with profile from server
  if (userId) {
    try {
      const response = await fetch(`/api/auth/me/${userId}`);
      const data = await response.json();
      if (data.success) {
        user = {
          name: data.user.name,
          preferredName: data.user.preferredName || data.user.name,
          email: data.user.email,
          apps: ['files', 'browser', 'settings']
        };
        userProfile = data.profile;
        console.log('[StarterNode Desktop] Profile loaded:', userProfile);
      }
    } catch (error) {
      console.log('[StarterNode Desktop] Failed to fetch profile:', error);
    }
  }

  // Fallback to default if still no user
  if (!user) {
    try {
      const url = userId ? `/api/user?userId=${userId}` : '/api/user';
      const response = await fetch(url);
      user = await response.json();
    } catch (error) {
      console.log('[StarterNode Desktop] Using default user');
      user = {
        name: 'User',
        preferredName: 'User',
        apps: ['files', 'settings']
      };
    }
  }

  // Render UI
  renderHeader();
  renderApps();
  renderDock();
  renderRecentActivity();

  console.log('[StarterNode Desktop] Ready');
}

function renderHeader() {
  const nameEl = document.getElementById('userName');
  const avatarEl = document.getElementById('userAvatar');
  const dropdownName = document.getElementById('dropdownName');
  const dropdownEmail = document.getElementById('dropdownEmail');

  const displayName = user.preferredName || user.name || 'User';
  nameEl.textContent = displayName;
  avatarEl.textContent = displayName[0].toUpperCase();

  // Update dropdown
  if (dropdownName) dropdownName.textContent = displayName;
  if (dropdownEmail) dropdownEmail.textContent = user.email || '';
}

function renderApps() {
  const grid = document.getElementById('appGrid');
  grid.innerHTML = '';

  // User's apps
  const userApps = user.apps || ['files', 'settings'];

  userApps.forEach(appId => {
    const app = APPS[appId];
    if (app) {
      grid.appendChild(createAppCard(app));
    }
  });

  // Add app card
  grid.appendChild(createAddAppCard());

  // Initialize Lucide icons for app cards
  refreshIcons();
}

function createAppCard(app) {
  const card = document.createElement('div');
  card.className = 'app-card';
  card.onclick = () => launchApp(app.id);

  // Support both Lucide icons and image-based icons
  const iconContent = app.iconImage
    ? `<img src="${app.iconImage}" alt="${app.name}" class="app-icon-img">`
    : `<i data-lucide="${app.icon}" class="sn-icon"></i>`;

  card.innerHTML = `
    <div class="app-icon" style="background: ${app.iconBg}">
      ${iconContent}
    </div>
    <div class="app-name">${app.name}</div>
    <div class="app-description">${app.description}</div>
  `;

  return card;
}

function createAddAppCard() {
  const card = document.createElement('div');
  card.className = 'app-card add-app';
  card.onclick = () => showAppStore();

  card.innerHTML = `
    <div class="app-icon">
      <i data-lucide="plus" class="sn-icon"></i>
    </div>
    <div class="app-name">Add App</div>
    <div class="app-description">Get more apps</div>
  `;

  return card;
}

function renderDock() {
  const dock = document.getElementById('dock');
  dock.innerHTML = '';

  const userApps = user.apps || ['files', 'settings'];

  userApps.forEach(appId => {
    const app = APPS[appId];
    if (app) {
      const item = document.createElement('div');
      item.className = 'dock-item' + (currentApp === appId ? ' active' : '');
      item.style.background = app.iconBg;
      // Support both Lucide icons and image-based icons
      item.innerHTML = app.iconImage
        ? `<img src="${app.iconImage}" alt="${app.name}" class="dock-icon-img">`
        : `<i data-lucide="${app.icon}" class="sn-icon"></i>`;
      item.onclick = () => launchApp(appId);
      item.title = app.name;
      dock.appendChild(item);
    }
  });

  // Re-initialize Lucide icons for dock
  if (window.lucide) {
    lucide.createIcons();
  }
}

async function renderRecentActivity() {
  const list = document.getElementById('activityList');

  try {
    const response = await fetch('/api/recent-activity');
    const activities = await response.json();

    if (!activities || activities.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <i data-lucide="inbox" class="sn-icon sn-icon--2xl sn-icon--muted"></i>
          <p>No recent activity</p>
          <p class="hint">Start using an app to see activity here</p>
        </div>
      `;
      refreshIcons();
      return;
    }

    list.innerHTML = activities.map(activity => `
      <div class="activity-item" onclick="resumeActivity('${activity.id}')">
        <div class="activity-icon" style="background: ${APPS[activity.app]?.iconBg || '#999'}">
          <i data-lucide="${APPS[activity.app]?.icon || 'file'}" class="sn-icon"></i>
        </div>
        <div class="activity-details">
          <div class="activity-title">${activity.title}</div>
          <div class="activity-time">${activity.timeAgo}</div>
        </div>
      </div>
    `).join('');
    refreshIcons();
  } catch (error) {
    console.log('[StarterNode Desktop] Failed to load activity');
  }
}

// Helper to refresh Lucide icons after dynamic content
function refreshIcons() {
  if (window.lucide) {
    lucide.createIcons();
  }
}

// App Management
async function launchApp(appId) {
  const app = APPS[appId];
  if (!app) return;

  console.log(`[AOS Desktop] Launching ${app.name}...`);

  currentApp = appId;

  // Browser app - special handling
  if (appId === 'browser') {
    // Check if running in Electron
    if (window.aos && window.aos.isElectron) {
      // Use Electron's embedded browser view
      console.log('[AOS Desktop] Opening browser in Electron view...');
      await window.aos.browser.open('https://google.com');
      showBrowserToolbar();
      renderDock();
    } else {
      // Fallback: call API to launch native browser
      try {
        const response = await fetch('/api/browser/launch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: 'https://google.com' })
        });
        const result = await response.json();
        console.log(`[AOS Desktop] Native browser launched:`, result);
      } catch (error) {
        console.error(`[AOS Desktop] Failed to launch browser:`, error);
      }
    }
    return;
  }

  // Other native apps - call API to launch
  if (app.native && app.launchApi) {
    try {
      const response = await fetch(app.launchApi, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: 'https://google.com' })
      });
      const result = await response.json();
      console.log(`[AOS Desktop] Native app launched:`, result);
      currentApp = null;
    } catch (error) {
      console.error(`[AOS Desktop] Failed to launch native app:`, error);
    }
    return;
  }

  // Web apps - redirect to path
  if (app.path) {
    window.location.href = app.path;
  }
}

function closeApp() {
  currentApp = null;

  const appWindow = document.getElementById('appWindow');
  appWindow.classList.remove('active');

  renderDock();
  history.pushState({}, 'StarterNode', '/desktop');
}

function resumeActivity(activityId) {
  console.log(`[StarterNode Desktop] Resuming activity: ${activityId}`);
  // TODO: Implement activity resume
}

function showAppStore() {
  alert('App Store coming soon!\n\nFuture apps:\n- CRM\n- Store\n- Social\n- Analytics');
}

// Handle browser back/forward
window.onpopstate = (event) => {
  if (event.state && event.state.app) {
    launchApp(event.state.app);
  } else {
    closeApp();
  }
};

// Browser Toolbar Functions
function showBrowserToolbar() {
  const toolbar = document.getElementById('browserToolbar');
  const main = document.querySelector('.desktop-main');
  if (toolbar) {
    toolbar.classList.add('active');
    if (main) main.style.display = 'none';
    refreshIcons();
  }
}

function hideBrowserToolbar() {
  const toolbar = document.getElementById('browserToolbar');
  const main = document.querySelector('.desktop-main');
  if (toolbar) {
    toolbar.classList.remove('active');
    if (main) main.style.display = '';
  }
}

async function closeBrowser() {
  if (window.aos && window.aos.isElectron) {
    await window.aos.browser.close();
  }
  hideBrowserToolbar();
  currentApp = null;
  renderDock();
}

async function navigateBrowser(url) {
  if (window.aos && window.aos.isElectron) {
    if (!url.startsWith('http')) {
      url = 'https://' + url;
    }
    await window.aos.browser.navigate(url);
  }
}

// Setup browser toolbar events
function setupBrowserToolbar() {
  const closeBtn = document.getElementById('browserClose');
  const urlInput = document.getElementById('browserUrl');

  if (closeBtn) {
    closeBtn.addEventListener('click', closeBrowser);
  }

  if (urlInput) {
    urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        navigateBrowser(urlInput.value);
      }
    });
  }
}

// AOS Title Bar Functions
function setupTitlebar() {
  const titlebar = document.getElementById('aosTitlebar');

  // Only show in Electron
  if (window.aos && window.aos.isElectron) {
    titlebar.classList.add('active');

    // Window controls
    document.getElementById('btnMinimize')?.addEventListener('click', () => {
      window.aos.window.minimize();
    });

    document.getElementById('btnMaximize')?.addEventListener('click', () => {
      window.aos.window.maximize();
    });

    document.getElementById('btnClose')?.addEventListener('click', () => {
      window.aos.window.close();
    });

    // Start clock
    updateClock();
    setInterval(updateClock, 1000);

    refreshIcons();
  }
}

function updateClock() {
  const clock = document.getElementById('titlebarClock');
  if (clock) {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const mins = now.getMinutes().toString().padStart(2, '0');
    clock.textContent = `${hours}:${mins}`;
  }
}

// User Menu Dropdown
function setupUserMenu() {
  const menuBtn = document.getElementById('userMenuBtn');
  const dropdown = document.getElementById('userDropdown');
  const logoutBtn = document.getElementById('logoutBtn');
  const lockBtn = document.getElementById('lockBtn');
  const settingsBtn = document.getElementById('settingsBtn');
  const accountBtn = document.getElementById('accountBtn');

  if (menuBtn && dropdown) {
    // Toggle dropdown on click
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('active');
      refreshIcons();
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target) && !menuBtn.contains(e.target)) {
        dropdown.classList.remove('active');
      }
    });
  }

  // Lock Screen
  if (lockBtn) {
    lockBtn.addEventListener('click', async () => {
      console.log('[StarterNode Desktop] Locking screen...');
      dropdown.classList.remove('active');

      if (window.aios && window.aios.auth) {
        await window.aios.auth.goToLock();
      } else {
        window.location.href = '/lock/';
      }
    });
  }

  // Logout
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      console.log('[StarterNode Desktop] Logging out...');
      dropdown.classList.remove('active');

      if (window.aios && window.aios.auth) {
        // Clear Electron session and go to auth
        await window.aios.auth.goToAuth();
      } else {
        // Web mode - redirect to auth
        window.location.href = '/auth/';
      }
    });
  }

  // Settings
  if (settingsBtn) {
    settingsBtn.addEventListener('click', () => {
      dropdown.classList.remove('active');
      launchApp('settings');
    });
  }

  // Account (same as settings for now)
  if (accountBtn) {
    accountBtn.addEventListener('click', () => {
      dropdown.classList.remove('active');
      launchApp('settings');
    });
  }
}

// Initialize on load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    init();
    setupBrowserToolbar();
    setupTitlebar();
    setupUserMenu();
  });
} else {
  init();
  setupBrowserToolbar();
  setupTitlebar();
  setupUserMenu();
}
