/**
 * AIOS Files App - File Explorer
 * Renders directly into window content (no iframe)
 * DYNAMIC - loads whatever is in the admin's home folder
 */

const FilesApp = {
  container: null,
  currentPath: '/',
  history: ['/'],
  historyIndex: 0,
  selectedItem: null,
  items: [],
  rootFolders: [], // Dynamically loaded from API

  /**
   * Render the Files app into a container
   */
  render(container) {
    this.container = container;

    // Render app structure (sidebar will be populated dynamically)
    container.innerHTML = `
      <div class="files-app">
        <!-- Toolbar -->
        <div class="files-toolbar">
          <button class="files-btn" id="files-btn-back" disabled>
            <i data-lucide="arrow-left" class="sn-icon sn-icon--sm"></i>
          </button>
          <button class="files-btn" id="files-btn-forward" disabled>
            <i data-lucide="arrow-right" class="sn-icon sn-icon--sm"></i>
          </button>
          <button class="files-btn" id="files-btn-up" disabled>
            <i data-lucide="arrow-up" class="sn-icon sn-icon--sm"></i>
          </button>
          <div class="files-path-bar" id="files-path-bar">
            <span class="files-path-segment" data-path="/">Home</span>
          </div>
          <button class="files-btn" id="files-btn-new-folder">
            <i data-lucide="folder-plus" class="sn-icon sn-icon--sm"></i>
          </button>
          <button class="files-btn" id="files-btn-refresh">
            <i data-lucide="refresh-cw" class="sn-icon sn-icon--sm"></i>
          </button>
        </div>

        <!-- Main Content -->
        <div class="files-main">
          <!-- Sidebar (dynamically populated) -->
          <div class="files-sidebar">
            <div class="files-sidebar-section" id="files-sidebar-folders">
              <div class="files-sidebar-title">Folders</div>
              <div class="files-sidebar-item active" data-path="/">
                <i data-lucide="home" class="sn-icon sn-icon--sm"></i>
                <span>Home</span>
              </div>
              <!-- Dynamic folders loaded here -->
            </div>
          </div>

          <!-- File Grid -->
          <div class="files-content">
            <div class="files-grid" id="files-grid"></div>
            <div class="files-empty" id="files-empty" style="display: none;">
              <i data-lucide="folder-open" class="sn-icon sn-icon--2xl sn-icon--muted"></i>
              <p>This folder is empty</p>
            </div>
          </div>
        </div>

        <!-- Status Bar -->
        <div class="files-statusbar" id="files-statusbar">
          Loading...
        </div>
      </div>
    `;

    // Initialize icons
    if (window.lucide) lucide.createIcons();

    // Setup toolbar event listeners
    this.setupToolbarEvents();

    // Load initial directory (this will also populate the sidebar)
    this.loadDirectory('/');
  },

  setupToolbarEvents() {
    const container = this.container;

    // Toolbar buttons
    container.querySelector('#files-btn-back').onclick = () => this.goBack();
    container.querySelector('#files-btn-forward').onclick = () => this.goForward();
    container.querySelector('#files-btn-up').onclick = () => this.goUp();
    container.querySelector('#files-btn-refresh').onclick = () => this.refresh();
    container.querySelector('#files-btn-new-folder').onclick = () => this.createNewFolder();
  },

  /**
   * Dynamically build sidebar from root folders
   */
  buildSidebar(items) {
    const sidebarSection = this.container.querySelector('#files-sidebar-folders');

    // Start with Home
    let html = `
      <div class="files-sidebar-title">Folders</div>
      <div class="files-sidebar-item ${this.currentPath === '/' ? 'active' : ''}" data-path="/">
        <i data-lucide="home" class="sn-icon sn-icon--sm"></i>
        <span>Home</span>
      </div>
    `;

    // Add all root-level folders dynamically
    const folders = items.filter(item => item.isDirectory);
    this.rootFolders = folders;

    folders.forEach(folder => {
      const isActive = this.currentPath === folder.path || this.currentPath.startsWith(folder.path + '/');
      html += `
        <div class="files-sidebar-item ${isActive ? 'active' : ''}" data-path="${folder.path}">
          <i data-lucide="folder" class="sn-icon sn-icon--sm"></i>
          <span>${folder.name}</span>
        </div>
      `;
    });

    sidebarSection.innerHTML = html;

    // Refresh icons
    if (window.lucide) lucide.createIcons();

    // Add click handlers to sidebar items
    sidebarSection.querySelectorAll('.files-sidebar-item').forEach(item => {
      item.onclick = () => this.navigate(item.dataset.path);
    });
  },

  async loadDirectory(dirPath) {
    try {
      const response = await fetch(`/api/files/list?path=${encodeURIComponent(dirPath)}`);
      const data = await response.json();

      if (data.error) {
        console.error('[Files] Error:', data.error);
        this.container.querySelector('#files-statusbar').textContent = 'Error: ' + data.error;
        return;
      }

      this.currentPath = data.path || '/';
      this.items = data.items || [];

      // If at root, build the sidebar dynamically from folders
      if (this.currentPath === '/') {
        this.buildSidebar(this.items);
      } else {
        // Just update active state in sidebar
        this.updateSidebarActive();
      }

      this.renderFileList();
      this.updatePathBar();
      this.updateToolbar(data.parent);
      this.updateStatusBar();
    } catch (error) {
      console.error('[Files] Failed to load directory:', error);
      this.container.querySelector('#files-statusbar').textContent = 'Error loading directory';
    }
  },

  /**
   * Update sidebar active state without rebuilding
   */
  updateSidebarActive() {
    this.container.querySelectorAll('.files-sidebar-item').forEach(item => {
      const itemPath = item.dataset.path;
      const isActive = itemPath === '/'
        ? this.currentPath === '/'
        : (this.currentPath === itemPath || this.currentPath.startsWith(itemPath + '/'));
      item.classList.toggle('active', isActive);
    });
  },

  renderFileList() {
    const grid = this.container.querySelector('#files-grid');
    const emptyState = this.container.querySelector('#files-empty');

    if (this.items.length === 0) {
      grid.innerHTML = '';
      emptyState.style.display = 'flex';
      return;
    }

    emptyState.style.display = 'none';
    grid.innerHTML = this.items.map(item => `
      <div class="files-item" data-path="${item.path}" data-name="${item.name}" data-is-dir="${item.isDirectory}">
        <div class="files-item-icon">
          <i data-lucide="${item.isDirectory ? 'folder' : this.getFileIcon(item.name)}" class="sn-icon sn-icon--xl"></i>
        </div>
        <div class="files-item-name">${item.name}</div>
      </div>
    `).join('');

    // Refresh icons
    if (window.lucide) lucide.createIcons();

    // Add click handlers
    grid.querySelectorAll('.files-item').forEach(el => {
      el.onclick = () => this.selectItem(el);
      el.ondblclick = () => this.openItem(el.dataset.path, el.dataset.isDir === 'true');
    });
  },

  getFileIcon(name) {
    const ext = name.split('.').pop().toLowerCase();
    const icons = {
      js: 'file-code', ts: 'file-code', json: 'file-json',
      html: 'file-code', css: 'file-code', scss: 'file-code',
      md: 'file-text', txt: 'file-text', log: 'file-text',
      png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', svg: 'image',
      mp3: 'music', wav: 'music', mp4: 'video', mov: 'video',
      pdf: 'file-text', doc: 'file-text', docx: 'file-text',
      zip: 'archive', tar: 'archive', gz: 'archive',
      sh: 'terminal', py: 'file-code', rb: 'file-code'
    };
    return icons[ext] || 'file';
  },

  updatePathBar() {
    const pathBar = this.container.querySelector('#files-path-bar');
    const segments = this.currentPath === '/' ? [''] : this.currentPath.split('/');

    pathBar.innerHTML = segments.map((seg, i) => {
      const path = segments.slice(0, i + 1).join('/') || '/';
      const name = seg || 'Home';
      return `<span class="files-path-segment" data-path="${path}">${name}</span>` +
             (i < segments.length - 1 ? '<span class="files-path-sep">/</span>' : '');
    }).join('');

    // Add click handlers
    pathBar.querySelectorAll('.files-path-segment').forEach(el => {
      el.onclick = () => this.navigate(el.dataset.path);
    });
  },

  updateToolbar(parent) {
    this.container.querySelector('#files-btn-back').disabled = this.historyIndex <= 0;
    this.container.querySelector('#files-btn-forward').disabled = this.historyIndex >= this.history.length - 1;
    this.container.querySelector('#files-btn-up').disabled = !parent || this.currentPath === '/';
  },

  updateStatusBar() {
    const statusBar = this.container.querySelector('#files-statusbar');
    const folders = this.items.filter(i => i.isDirectory).length;
    const files = this.items.filter(i => !i.isDirectory).length;
    statusBar.textContent = `${folders} folder${folders !== 1 ? 's' : ''}, ${files} file${files !== 1 ? 's' : ''}`;
  },

  navigate(path) {
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(path);
    this.historyIndex = this.history.length - 1;
    this.loadDirectory(path);
  },

  goBack() {
    if (this.historyIndex > 0) {
      this.historyIndex--;
      this.loadDirectory(this.history[this.historyIndex]);
    }
  },

  goForward() {
    if (this.historyIndex < this.history.length - 1) {
      this.historyIndex++;
      this.loadDirectory(this.history[this.historyIndex]);
    }
  },

  goUp() {
    const parentPath = this.currentPath.split('/').slice(0, -1).join('/') || '/';
    this.navigate(parentPath);
  },

  refresh() {
    this.loadDirectory(this.currentPath);
  },

  selectItem(element) {
    this.container.querySelectorAll('.files-item.selected').forEach(el => el.classList.remove('selected'));
    element.classList.add('selected');
    this.selectedItem = {
      path: element.dataset.path,
      name: element.dataset.name,
      isDirectory: element.dataset.isDir === 'true'
    };
  },

  openItem(path, isDirectory) {
    if (isDirectory) {
      this.navigate(path);
    } else {
      console.log('[Files] Open file:', path);
      // TODO: Open file in editor/viewer
    }
  },

  async createNewFolder() {
    const name = prompt('Folder name:');
    if (!name) return;

    const path = this.currentPath === '/' ? name : `${this.currentPath}/${name}`;
    try {
      const response = await fetch('/api/files/mkdir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: path })
      });
      const data = await response.json();
      if (data.success) {
        this.refresh();
      } else {
        alert('Error: ' + data.error);
      }
    } catch (error) {
      console.error('[Files] Failed to create folder:', error);
    }
  },

  /**
   * Cleanup when window closes
   */
  destroy() {
    this.container = null;
    this.items = [];
  }
};

// Register with AppRegistry
window.AppRegistry = window.AppRegistry || {};
window.AppRegistry.files = FilesApp;
