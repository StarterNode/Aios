/**
 * AIOS Terminal App - Direct Rendering (NO IFRAMES)
 * Uses xterm.js to render a real terminal in the window
 */

const TerminalApp = {
  container: null,
  term: null,
  fitAddon: null,
  ws: null,
  sessionId: null,
  reconnectAttempts: 0,
  maxReconnectAttempts: 5,

  /**
   * Render the Terminal app into a container
   */
  render(container) {
    this.container = container;

    // Render terminal structure
    container.innerHTML = `
      <div class="terminal-app">
        <div class="terminal-container" id="terminal-xterm"></div>
        <div class="terminal-statusbar">
          <div class="terminal-status-left">
            <span class="terminal-status-dot" id="terminal-conn-dot"></span>
            <span id="terminal-conn-text">Connecting...</span>
          </div>
          <div class="terminal-status-right">
            <span id="terminal-size">--x--</span>
          </div>
        </div>
      </div>
    `;

    // Load xterm if not already loaded
    this.loadXterm().then(() => {
      this.initTerminal();
      this.connect();
    });
  },

  /**
   * Load xterm.js dynamically
   */
  async loadXterm() {
    // Check if already loaded
    if (window.Terminal) return;

    // Load CSS
    if (!document.querySelector('link[href*="xterm.css"]')) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'https://cdn.jsdelivr.net/npm/xterm@5.3.0/css/xterm.css';
      document.head.appendChild(css);
    }

    // Load xterm.js
    await this.loadScript('https://cdn.jsdelivr.net/npm/xterm@5.3.0/lib/xterm.min.js');
    await this.loadScript('https://cdn.jsdelivr.net/npm/xterm-addon-fit@0.8.0/lib/xterm-addon-fit.min.js');
  },

  loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  },

  /**
   * Initialize xterm terminal
   */
  initTerminal() {
    const termContainer = this.container.querySelector('#terminal-xterm');

    this.term = new Terminal({
      cursorBlink: true,
      cursorStyle: 'block',
      fontSize: 14,
      fontFamily: '"SF Mono", "Fira Code", "Cascadia Code", Menlo, Monaco, "Courier New", monospace',
      theme: {
        background: '#0d1117',
        foreground: '#c9d1d9',
        cursor: '#58a6ff',
        cursorAccent: '#0d1117',
        selection: 'rgba(56, 139, 253, 0.4)',
        black: '#484f58',
        red: '#ff7b72',
        green: '#3fb950',
        yellow: '#d29922',
        blue: '#58a6ff',
        magenta: '#bc8cff',
        cyan: '#39c5cf',
        white: '#b1bac4',
        brightBlack: '#6e7681',
        brightRed: '#ffa198',
        brightGreen: '#56d364',
        brightYellow: '#e3b341',
        brightBlue: '#79c0ff',
        brightMagenta: '#d2a8ff',
        brightCyan: '#56d4dd',
        brightWhite: '#f0f6fc'
      },
      allowTransparency: true,
      scrollback: 10000
    });

    // Load fit addon
    this.fitAddon = new FitAddon.FitAddon();
    this.term.loadAddon(this.fitAddon);

    // Open terminal
    this.term.open(termContainer);

    // Fit to container
    setTimeout(() => {
      this.fitAddon.fit();
      this.updateSizeDisplay();
    }, 100);

    // Handle input
    this.term.onData((data) => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'input', data: data }));
      }
    });

    // Handle resize
    this.term.onResize(({ cols, rows }) => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'resize', cols: cols, rows: rows }));
      }
      this.updateSizeDisplay();
    });

    // Window resize handler
    this.resizeObserver = new ResizeObserver(() => {
      if (this.fitAddon) {
        this.fitAddon.fit();
      }
    });
    this.resizeObserver.observe(termContainer);
  },

  /**
   * Connect to WebSocket terminal backend
   */
  connect() {
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsHost = window.location.host;
    const wsUrl = `${wsProtocol}//${wsHost}/ws/terminal`;

    this.ws = new WebSocket(wsUrl);

    this.ws.onopen = () => {
      console.log('[Terminal] WebSocket connected');
      this.reconnectAttempts = 0;
      this.setConnectionStatus(true);
    };

    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);

        switch (msg.type) {
          case 'ready':
            this.sessionId = msg.sessionId;
            this.term.focus();
            // Send initial resize
            this.ws.send(JSON.stringify({
              type: 'resize',
              cols: this.term.cols,
              rows: this.term.rows
            }));
            break;

          case 'output':
            this.term.write(msg.data);
            break;

          case 'exit':
            this.term.write('\r\n\x1b[33m[Process exited with code ' + msg.code + ']\x1b[0m\r\n');
            this.setConnectionStatus(false);
            break;
        }
      } catch (err) {
        console.error('[Terminal] Message parse error:', err);
      }
    };

    this.ws.onclose = () => {
      console.log('[Terminal] WebSocket closed');
      this.setConnectionStatus(false);

      // Attempt reconnection
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        this.term.write(`\r\n\x1b[33m[Reconnecting... attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}]\x1b[0m\r\n`);
        setTimeout(() => this.connect(), 2000);
      } else {
        this.term.write('\r\n\x1b[31m[Connection lost. Close and reopen terminal.]\x1b[0m\r\n');
      }
    };

    this.ws.onerror = (error) => {
      console.error('[Terminal] WebSocket error:', error);
    };
  },

  setConnectionStatus(connected) {
    const dot = this.container.querySelector('#terminal-conn-dot');
    const text = this.container.querySelector('#terminal-conn-text');

    if (connected) {
      dot.classList.add('connected');
      dot.classList.remove('disconnected');
      text.textContent = 'Connected';
    } else {
      dot.classList.remove('connected');
      dot.classList.add('disconnected');
      text.textContent = 'Disconnected';
    }
  },

  updateSizeDisplay() {
    const sizeEl = this.container.querySelector('#terminal-size');
    if (sizeEl && this.term) {
      sizeEl.textContent = `${this.term.cols}x${this.term.rows}`;
    }
  },

  /**
   * Cleanup when window closes
   */
  destroy() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.term) {
      this.term.dispose();
      this.term = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    this.container = null;
  }
};

// Register with AppRegistry
window.AppRegistry = window.AppRegistry || {};
window.AppRegistry.terminal = TerminalApp;
