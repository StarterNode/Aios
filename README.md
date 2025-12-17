# AIOS - Agentic Operating System

**Bare Metal AI Operating System by StarterNode**

*Built for Operators*

Version: 1.5.0 | December 17, 2025

---

## What is AIOS?

AIOS is an operating system where **AI is the primary operator** and humans are the beneficiaries. Not an app running on an OS - it IS the OS.

- **Brahman** - The AI foundation layer with hands (terminal), feet (filesystem), and eyes (browser)
- **Multi-Tenant** - Unlimited isolated profiles from day one
- **Edge-First** - All processing on YOUR hardware, your data never leaves
- **10-Second Boot** - Power to AI-ready in 10 seconds

---

## Technical Specification

**All documentation lives in `/operations`** - the living technical spec that evolves with the system.

```
operations/
├── 01_Vision/
│   └── CANTO_01_The_future_of_Aios.md    # Vision & architecture overview
│
└── 02_Architecture/
    ├── CANTO_01_PHILOSOPHY.md            # Vedic foundation, bare metal principles
    ├── CANTO_02_ARCHITECTURE.md          # System topology & components
    ├── CANTO_03_BOOT_SEQUENCE.md         # BIOS to Brahman flow
    ├── CANTO_04_AUTH_SYSTEM.md           # Multi-tenant auth, PocketBase
    ├── CANTO_05_BRAHMAN_TOOLS.md         # AI hands, feet, eyes
    ├── CANTO_06_UI_SPEC.md               # Design system & views
    └── CANTO_07_BUILD_SCRIPT.md          # USB image creation
```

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
│  │   /api/auth    /api/brahman    /api/settings          │  │
│  └───────────────────────────────────────────────────────┘  │
│         │                    │                    │          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  POCKETBASE  │  │   BRAHMAN    │  │  FILESYSTEM  │       │
│  │   :8090      │  │  AI Tools    │  │   /aios      │       │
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
├── system/               # Core OS code
│   ├── server/           # Node.js HTTP server (kernel)
│   │   ├── os.js         # Main server
│   │   ├── routes/       # API endpoints
│   │   └── services/     # Business logic
│   │
│   ├── desktop/          # UI (served by Node)
│   │   ├── splash.html   # Boot splash
│   │   ├── auth.html     # Login/register
│   │   ├── lock.html     # Lock screen
│   │   └── desktop.html  # Main desktop
│   │
│   ├── brahman/          # AI foundation layer
│   │   ├── tools/        # Terminal, files, browser, system
│   │   └── providers/    # Anthropic, OpenAI, Vast.ai
│   │
│   ├── electron/         # Electron wrapper (dev mode)
│   │   ├── main.js       # Main process
│   │   └── preload.js    # IPC bridge
│   │
│   └── recovery/         # Recovery mode terminal
│
├── kernel/               # Bare metal entry point
│   └── index.js          # Kernel bootstrap
│
├── config/               # System configuration
│   ├── init.sh           # Boot script
│   ├── shutdown.sh       # Shutdown script
│   ├── aios.conf         # Configuration
│   ├── systemd/          # Service files
│   └── defaults/         # Default configs
│
├── operations/           # Technical specification (living docs)
│   ├── 01_Vision/        # What we're building
│   └── 02_Architecture/  # How it works
│
├── pocketbase/           # Auth database
├── apps/                 # System applications
├── assets/               # Images, logos
├── build-aios.sh         # USB image builder
└── package.json
```

---

## Brahman - The AI Layer

Brahman is the AI foundation - the "body" that any AI model can inhabit.

**Tools:**
- `terminal_*` - Execute commands, read/write PTY sessions
- `files_*` - Read, write, list, search filesystem
- `browser_*` - Navigate, click, type via CDP
- `system_*` - System info, network, WiFi, services

**Providers** (configurable via Settings):
- Anthropic (Claude)
- OpenAI (GPT)
- Vast.ai / Self-hosted (Qwen, etc.)
- Custom OpenAI-compatible endpoints

No hardcoded API keys - all configuration via GUI.

---

## Boot Sequence (Bare Metal)

```
0s   BIOS/UEFI
2s   GRUB → AIOS
5s   Linux + systemd
7s   Services: PocketBase → Kernel → tmux
9s   Chromium kiosk → localhost:8080/splash
10s  Brahman ready
```

---

## Key Commands

```bash
# Development
npm start              # Electron app
npm run server         # Web server only
npm run recovery       # Recovery terminal

# Bare Metal
sudo ./build-aios.sh   # Create USB image

# Cleanup
killall -9 node electron && fuser -k 8080/tcp
```

---

## Multi-Tenant Architecture

| Role | Path | Access |
|------|------|--------|
| **Admin** | `/aios/{preferredName}/` | Full system access |
| **Tenant** | `/aios/tenants/{userId}/` | Sandboxed to own directory |

Each profile has isolated:
- Home directory
- Browser sessions
- AI memory
- Settings

---

## Hardware Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| CPU | x86_64, 2 cores | 4+ cores |
| RAM | 4GB | 8GB+ |
| Storage | 8GB USB | 16GB+ SSD |
| Display | 1280x720 | 1920x1080 |
| Network | WiFi or Ethernet | Both |

---

**StarterNode LLC** - *Built for Operators*
