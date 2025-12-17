/**
 * AIOS Desktop - Window Manager
 * Handles draggable, resizable windows for apps
 */

const WindowManager = {
  windows: new Map(),
  activeWindow: null,
  zIndexCounter: 100,

  // Default window settings
  defaults: {
    width: 900,
    height: 600,
    minWidth: 400,
    minHeight: 300
  },

  /**
   * Initialize window manager
   */
  init() {
    // Create window container if not exists
    if (!document.getElementById('window-container')) {
      const container = document.createElement('div');
      container.id = 'window-container';
      container.className = 'window-container';
      document.querySelector('.desktop')?.appendChild(container);
    }

    // Global mouse events for dragging/resizing
    document.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    document.addEventListener('mouseup', () => this.handleMouseUp());

    console.log('[WindowManager] Initialized');
  },

  /**
   * Create a new window
   * @param {Object} options - Window options
   * @param {string} options.id - Window ID
   * @param {string} options.title - Window title
   * @param {string} options.icon - Lucide icon name
   * @param {string} options.appId - App ID to render (uses AppRegistry)
   * @param {number} options.width - Window width
   * @param {number} options.height - Window height
   */
  create(options) {
    const id = options.id || `window-${Date.now()}`;
    const title = options.title || 'Window';
    const icon = options.icon || 'square';
    const appId = options.appId;
    const width = options.width || this.defaults.width;
    const height = options.height || this.defaults.height;

    // Calculate center position
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const x = options.x ?? Math.max(50, (viewportWidth - width) / 2);
    const y = options.y ?? Math.max(50, (viewportHeight - height) / 2);

    // Create window element
    const windowEl = document.createElement('div');
    windowEl.id = id;
    windowEl.className = 'app-window-frame';
    windowEl.style.cssText = `
      left: ${x}px;
      top: ${y}px;
      width: ${width}px;
      height: ${height}px;
      z-index: ${++this.zIndexCounter};
    `;

    windowEl.innerHTML = `
      <div class="window-titlebar" data-window-id="${id}">
        <div class="window-titlebar-left">
          <div class="window-controls">
            <button class="window-control close" data-action="close" title="Close">
              <svg viewBox="0 0 12 12"><line x1="2" y1="2" x2="10" y2="10"/><line x1="10" y1="2" x2="2" y2="10"/></svg>
            </button>
            <button class="window-control minimize" data-action="minimize" title="Minimize">
              <svg viewBox="0 0 12 12"><line x1="2" y1="6" x2="10" y2="6"/></svg>
            </button>
            <button class="window-control maximize" data-action="maximize" title="Maximize">
              <svg viewBox="0 0 12 12"><rect x="2" y="2" width="8" height="8" rx="1"/></svg>
            </button>
          </div>
        </div>
        <div class="window-titlebar-center">
          <i data-lucide="${icon}" class="window-icon"></i>
          <span class="window-title">${title}</span>
        </div>
        <div class="window-titlebar-right"></div>
      </div>
      <div class="window-content" id="${id}-content">
        <!-- App renders here directly -->
      </div>
      <div class="window-resize-handle nw" data-resize="nw"></div>
      <div class="window-resize-handle n" data-resize="n"></div>
      <div class="window-resize-handle ne" data-resize="ne"></div>
      <div class="window-resize-handle e" data-resize="e"></div>
      <div class="window-resize-handle se" data-resize="se"></div>
      <div class="window-resize-handle s" data-resize="s"></div>
      <div class="window-resize-handle sw" data-resize="sw"></div>
      <div class="window-resize-handle w" data-resize="w"></div>
    `;

    // Add to container
    document.getElementById('window-container')?.appendChild(windowEl);

    // Store window data
    this.windows.set(id, {
      id,
      element: windowEl,
      title,
      icon,
      appId,
      minimized: false,
      maximized: false,
      prevBounds: null
    });

    // Setup event listeners
    this.setupWindowEvents(windowEl, id);

    // Focus window
    this.focus(id);

    // Render app content if appId provided
    if (appId && window.AppRegistry && window.AppRegistry[appId]) {
      const contentEl = document.getElementById(`${id}-content`);
      window.AppRegistry[appId].render(contentEl);
    }

    // Refresh Lucide icons
    if (window.lucide) {
      lucide.createIcons();
    }

    console.log(`[WindowManager] Created window: ${id}`);
    return id;
  },

  /**
   * Setup window event listeners
   */
  setupWindowEvents(windowEl, windowId) {
    const titlebar = windowEl.querySelector('.window-titlebar');
    const controls = windowEl.querySelectorAll('.window-control');
    const resizeHandles = windowEl.querySelectorAll('.window-resize-handle');

    // Titlebar drag
    titlebar.addEventListener('mousedown', (e) => {
      if (e.target.closest('.window-control')) return;
      this.startDrag(windowId, e);
    });

    // Window focus on click
    windowEl.addEventListener('mousedown', () => {
      this.focus(windowId);
    });

    // Control buttons
    controls.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = btn.dataset.action;
        if (action === 'close') this.close(windowId);
        else if (action === 'minimize') this.minimize(windowId);
        else if (action === 'maximize') this.toggleMaximize(windowId);
      });
    });

    // Resize handles
    resizeHandles.forEach(handle => {
      handle.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        this.startResize(windowId, e, handle.dataset.resize);
      });
    });

    // Double-click titlebar to maximize
    titlebar.addEventListener('dblclick', (e) => {
      if (!e.target.closest('.window-control')) {
        this.toggleMaximize(windowId);
      }
    });
  },

  /**
   * Focus a window
   */
  focus(windowId) {
    const win = this.windows.get(windowId);
    if (!win) return;

    // Remove active from all windows
    this.windows.forEach(w => {
      w.element.classList.remove('active');
    });

    // Set active
    win.element.classList.add('active');
    win.element.style.zIndex = ++this.zIndexCounter;
    this.activeWindow = windowId;
  },

  /**
   * Start dragging
   */
  startDrag(windowId, e) {
    const win = this.windows.get(windowId);
    if (!win || win.maximized) return;

    this.dragState = {
      windowId,
      startX: e.clientX,
      startY: e.clientY,
      startLeft: win.element.offsetLeft,
      startTop: win.element.offsetTop
    };

    win.element.classList.add('dragging');
    document.body.style.cursor = 'move';
    document.body.style.userSelect = 'none';
  },

  /**
   * Start resizing
   */
  startResize(windowId, e, direction) {
    const win = this.windows.get(windowId);
    if (!win || win.maximized) return;

    this.resizeState = {
      windowId,
      direction,
      startX: e.clientX,
      startY: e.clientY,
      startWidth: win.element.offsetWidth,
      startHeight: win.element.offsetHeight,
      startLeft: win.element.offsetLeft,
      startTop: win.element.offsetTop
    };

    win.element.classList.add('resizing');
    document.body.style.userSelect = 'none';
  },

  /**
   * Handle mouse move (drag/resize)
   */
  handleMouseMove(e) {
    // Dragging
    if (this.dragState) {
      const { windowId, startX, startY, startLeft, startTop } = this.dragState;
      const win = this.windows.get(windowId);
      if (!win) return;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      win.element.style.left = `${startLeft + dx}px`;
      win.element.style.top = `${Math.max(0, startTop + dy)}px`;
    }

    // Resizing
    if (this.resizeState) {
      const { windowId, direction, startX, startY, startWidth, startHeight, startLeft, startTop } = this.resizeState;
      const win = this.windows.get(windowId);
      if (!win) return;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      let newWidth = startWidth;
      let newHeight = startHeight;
      let newLeft = startLeft;
      let newTop = startTop;

      // Handle different resize directions
      if (direction.includes('e')) {
        newWidth = Math.max(this.defaults.minWidth, startWidth + dx);
      }
      if (direction.includes('w')) {
        const possibleWidth = startWidth - dx;
        if (possibleWidth >= this.defaults.minWidth) {
          newWidth = possibleWidth;
          newLeft = startLeft + dx;
        }
      }
      if (direction.includes('s')) {
        newHeight = Math.max(this.defaults.minHeight, startHeight + dy);
      }
      if (direction.includes('n')) {
        const possibleHeight = startHeight - dy;
        if (possibleHeight >= this.defaults.minHeight) {
          newHeight = possibleHeight;
          newTop = startTop + dy;
        }
      }

      win.element.style.width = `${newWidth}px`;
      win.element.style.height = `${newHeight}px`;
      win.element.style.left = `${newLeft}px`;
      win.element.style.top = `${Math.max(0, newTop)}px`;
    }
  },

  /**
   * Handle mouse up (end drag/resize)
   */
  handleMouseUp() {
    if (this.dragState) {
      const win = this.windows.get(this.dragState.windowId);
      if (win) {
        win.element.classList.remove('dragging');
      }
      this.dragState = null;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    if (this.resizeState) {
      const win = this.windows.get(this.resizeState.windowId);
      if (win) {
        win.element.classList.remove('resizing');
      }
      this.resizeState = null;
      document.body.style.userSelect = '';
    }
  },

  /**
   * Minimize window
   */
  minimize(windowId) {
    const win = this.windows.get(windowId);
    if (!win) return;

    win.minimized = true;
    win.element.classList.add('minimized');

    // Focus next window
    this.focusNext(windowId);
  },

  /**
   * Restore minimized window
   */
  restore(windowId) {
    const win = this.windows.get(windowId);
    if (!win) return;

    win.minimized = false;
    win.element.classList.remove('minimized');
    this.focus(windowId);
  },

  /**
   * Toggle maximize
   */
  toggleMaximize(windowId) {
    const win = this.windows.get(windowId);
    if (!win) return;

    if (win.maximized) {
      // Restore
      if (win.prevBounds) {
        win.element.style.left = `${win.prevBounds.left}px`;
        win.element.style.top = `${win.prevBounds.top}px`;
        win.element.style.width = `${win.prevBounds.width}px`;
        win.element.style.height = `${win.prevBounds.height}px`;
      }
      win.maximized = false;
      win.element.classList.remove('maximized');
    } else {
      // Store current bounds
      win.prevBounds = {
        left: win.element.offsetLeft,
        top: win.element.offsetTop,
        width: win.element.offsetWidth,
        height: win.element.offsetHeight
      };

      // Maximize (leave space for dock)
      const dockHeight = 80;
      win.element.style.left = '0px';
      win.element.style.top = '0px';
      win.element.style.width = '100%';
      win.element.style.height = `calc(100vh - ${dockHeight}px)`;

      win.maximized = true;
      win.element.classList.add('maximized');
    }
  },

  /**
   * Close window
   */
  close(windowId) {
    const win = this.windows.get(windowId);
    if (!win) return;

    win.element.classList.add('closing');

    setTimeout(() => {
      win.element.remove();
      this.windows.delete(windowId);

      // Focus next window
      this.focusNext(windowId);

      console.log(`[WindowManager] Closed window: ${windowId}`);
    }, 200);
  },

  /**
   * Focus next available window
   */
  focusNext(excludeId) {
    let highestZ = 0;
    let nextWindow = null;

    this.windows.forEach((win, id) => {
      if (id !== excludeId && !win.minimized) {
        const z = parseInt(win.element.style.zIndex) || 0;
        if (z > highestZ) {
          highestZ = z;
          nextWindow = id;
        }
      }
    });

    if (nextWindow) {
      this.focus(nextWindow);
    } else {
      this.activeWindow = null;
    }
  },

  /**
   * Get all open windows
   */
  getWindows() {
    return Array.from(this.windows.entries()).map(([id, win]) => ({
      id,
      title: win.title,
      icon: win.icon,
      minimized: win.minimized
    }));
  },

  /**
   * Check if window exists
   */
  exists(windowId) {
    return this.windows.has(windowId);
  }
};

// Export to window
window.WindowManager = WindowManager;
