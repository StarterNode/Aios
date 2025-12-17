# AIOS Changelog

**Version:** 1.5.0
**Date:** December 17, 2025
**Status:** BARE METAL READY - Brahman Integrated

---

## V1.5.0 - Brahman Integration & Documentation Overhaul

### Overview

Major release that integrates **Brahman** (the AI foundation layer) directly into AIOS, cleans all legacy documentation, and prepares the system for bare metal deployment on SanDisk USB.

**Tagline:** Built for Operators

---

### What's New

#### Brahman - AI Foundation Layer
**Status:** COMPLETE

Created `system/brahman/` - the AI "body" that any model can inhabit.

**Architecture:**
```
system/brahman/
├── index.js           # Provider config, tool registry
├── tools/
│   ├── files.js       # Sandboxed filesystem operations
│   ├── terminal.js    # tmux bridge + direct exec
│   ├── browser.js     # CDP control for Chromium
│   ├── system.js      # System info, network, WiFi
│   └── index.js       # Tool exports
└── providers/
    └── index.js       # Anthropic, OpenAI, Vast.ai abstraction
```

**Key Principles:**
- **Body owned, brain rented** - Tools are permanent, AI model is configurable
- **No hardcoded API keys** - All config via `/aios/config/providers.json`
- **Model agnostic** - Same tools work with Claude, GPT, Qwen, any OpenAI-compatible API

**API Endpoints Added:**
```
GET  /api/brahman/status           - AI system status
GET  /api/brahman/tools            - List available tools
POST /api/brahman/tools/execute    - Execute any tool

GET  /api/settings/providers       - List providers (keys masked)
POST /api/settings/providers/:id   - Update provider config
POST /api/settings/providers/:id/activate - Set active provider
POST /api/settings/providers/:id/test     - Test connection
```

---

#### systemd Service Files
**Status:** COMPLETE

Created production-ready service files for bare metal auto-restart.

**Files:**
```
config/systemd/
├── aios-pocketbase.service    # Database (auto-restart on crash)
├── aios-kernel.service        # Node.js server (depends on pocketbase)
├── aios-chromium.service      # Kiosk browser (depends on kernel)
└── aios-tmux.service          # tmux session for AI terminal access
```

---

#### Documentation Overhaul
**Status:** COMPLETE

- Removed all legacy "cockpit" references
- Cleaned operations/ to contain only bare metal relevant docs
- Updated README.md to point to `/operations` as canonical spec
- Archived legacy changelog to `operations/99_Legacy/`

**Clean Structure:**
```
operations/
├── 01_Vision/
│   └── CANTO_01_The_future_of_Aios.md
└── 02_Architecture/
    ├── CANTO_01_PHILOSOPHY.md      # Vedic foundation
    ├── CANTO_02_ARCHITECTURE.md    # System topology
    ├── CANTO_03_BOOT_SEQUENCE.md   # BIOS to Brahman
    ├── CANTO_04_AUTH_SYSTEM.md     # Multi-tenant auth
    ├── CANTO_05_BRAHMAN_TOOLS.md   # AI hands, feet, eyes
    ├── CANTO_06_UI_SPEC.md         # Design system
    └── CANTO_07_BUILD_SCRIPT.md    # USB image creation
```

---

#### Build Script Updates
**Status:** COMPLETE

Updated `build-aios.sh` to include:
- SSH server (for Claude Code remote access)
- Git (to pull updates)
- tmux (for AI terminal sessions)
- nano/vim (text editing)
- Python3 (various tools)
- systemd service installation
- Default providers.json config

---

### Files Created

**Brahman Layer:**
- `system/brahman/index.js` - Provider config, tool registry
- `system/brahman/tools/files.js` - Filesystem tools
- `system/brahman/tools/terminal.js` - Terminal/tmux tools
- `system/brahman/tools/browser.js` - CDP browser tools
- `system/brahman/tools/system.js` - System info tools
- `system/brahman/tools/index.js` - Tool exports
- `system/brahman/providers/index.js` - Multi-provider abstraction

**Configuration:**
- `config/systemd/aios-pocketbase.service`
- `config/systemd/aios-kernel.service`
- `config/systemd/aios-chromium.service`
- `config/systemd/aios-tmux.service`
- `config/defaults/providers.json`

### Files Modified

- `system/server/os.js` - Added Brahman & Settings API routes
- `build-aios.sh` - Added dev tools, systemd services
- `README.md` - Complete rewrite pointing to operations/
- `operations/02_Architecture/CANTO_01_PHILOSOPHY.md` - Removed cockpit refs
- `operations/02_Architecture/CANTO_07_BUILD_SCRIPT.md` - Updated paths

---

### Boot Time Target

```
0s   BIOS/UEFI
2s   GRUB → AIOS
5s   Linux + systemd
7s   Services: PocketBase → Kernel → tmux
9s   Chromium kiosk → localhost:8080/splash
10s  Brahman ready
```

---

### Multi-Tenant Architecture

| Role | Path | Access |
|------|------|--------|
| **Admin** | `/aios/{preferredName}/` | Full system access |
| **Tenant** | `/aios/tenants/{userId}/` | Sandboxed to own directory |

---

### Previous Versions

See `operations/99_Legacy/CHANGELOG_Dec17_2025.md` for V1.0.0 - V1.4.0 history.

---

*StarterNode LLC - Built for Operators*
