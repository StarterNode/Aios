# AIOS - Agentic Operating System

**Bare Metal AI Operating System by StarterNode**

---

## Quick Start

### Development (Electron)
```bash
npm install
npm start           # Launch with Electron
npm start -- --dev  # With DevTools
```

### Development (Web only)
```bash
npm run server      # Start server at :8080
# Open http://localhost:8080 in browser
```

### Bare Metal Build
```bash
sudo ./build-aios.sh                    # Create bootable image
sudo ./build-aios.sh --flash /dev/sdX   # Flash to USB
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         AIOS                                 │
│  ┌───────────────────────────────────────────────────────┐  │
│  │                  CHROMIUM KIOSK                        │  │
│  │   SPLASH → AUTH → LOCK → DESKTOP → [Apps]             │  │
│  └───────────────────────────────────────────────────────┘  │
│                          │ :8080                             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │                  NODE.JS KERNEL                        │  │
│  │   Routes: /api/auth, /api/user, /api/brahman          │  │
│  │   Services: auth, twilio, browser                     │  │
│  └───────────────────────────────────────────────────────┘  │
│         │                    │                    │          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  POCKETBASE  │  │   CHROMIUM   │  │  FILESYSTEM  │       │
│  │   :8090      │  │ CDP :9222    │  │   /aios      │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
│                                                              │
│  ═══════════════════════════════════════════════════════════│
│                        LINUX KERNEL                          │
│  ═══════════════════════════════════════════════════════════│
└─────────────────────────────────────────────────────────────┘
```

---

## Directory Structure

```
Aios/
├── kernel/           # Bare metal entry point
│   └── index.js      # Kernel bootstrap
│
├── server/           # Node.js HTTP server
│   ├── os.js         # Main server
│   ├── routes/       # API endpoints
│   └── services/     # Business logic
│
├── desktop/          # UI (served by Node)
│   ├── splash.html   # Boot splash
│   ├── auth.html     # Login/register
│   ├── lock.html     # Lock screen
│   ├── desktop.html  # Main desktop
│   ├── *.css         # Styles
│   ├── *.js          # Client scripts
│   └── tokens.css    # Design tokens
│
├── electron/         # Electron wrapper
│   ├── main.js       # Main process
│   └── preload.js    # IPC bridge
│
├── cockpit/          # Builder app (AI workspace)
│   ├── client/       # Frontend
│   └── server/       # Backend + AI agents
│
├── apps/             # System apps
│   └── browser/      # Browser launcher
│
├── pocketbase/       # Auth database
│   └── pb_migrations/
│
├── config/           # Bare metal config
│   ├── init.sh       # Boot script
│   ├── shutdown.sh   # Shutdown script
│   └── aios.conf     # Configuration
│
├── assets/           # Images, logos
├── build-aios.sh     # USB image builder
└── package.json
```

---

## Boot Sequence (Bare Metal)

1. **BIOS/UEFI** (2s)
2. **GRUB** → Select AIOS (2s)
3. **Linux Kernel** (3s)
4. **Systemd** → auto-login (2s)
5. **X11/Openbox** → /aios/config/init.sh
6. **init.sh**:
   - Start PocketBase (:8090)
   - Start Node kernel (:8080)
   - Start Chromium kiosk → localhost:8080/splash
7. **Splash** → Auth/Lock → Desktop

**Total: ~12 seconds**

---

## Key Files

| File | Purpose |
|------|---------|
| `server/os.js` | Main HTTP server |
| `server/services/auth.js` | PocketBase auth |
| `desktop/splash.html` | Boot splash |
| `desktop/auth.html` | 4-step registration |
| `desktop/lock.html` | Password lock screen |
| `desktop/desktop.html` | Main desktop |
| `electron/main.js` | Electron wrapper |
| `build-aios.sh` | USB image builder |

---

## Commands

```bash
# Development
npm start              # Electron app
npm run server         # Web server only

# Build
sudo ./build-aios.sh   # Create USB image

# Process management
killall -9 node electron && fuser -k 8080/tcp
```

---

**StarterNode LLC** - *Build Anything. Own Everything.*
