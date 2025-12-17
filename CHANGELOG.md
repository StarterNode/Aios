# AIOS Changelog

**Version:** 1.4.0
**Date:** December 17, 2025
**Status:** 🚀 LIVE - Modular Architecture & Multi-Tenant Ready

---

## V1.4.0 - Modular Overhaul & System Reorganization

### Overview

Major architectural overhaul that reorganizes AIOS into a modular, maintainable codebase. The `system/` folder now contains ALL core OS code (server, desktop, electron, recovery). Added multi-tenant architecture support, modularized all frontend JavaScript, and created a recovery mode terminal for system diagnostics.

---

### What's New

#### 🔧 Files App - Dynamic File Explorer (In Progress)
**Status:** IN PROGRESS - Path validation needs debugging on bare metal

Built a native Files app that provides a dynamic window into the admin's home folder. Critical foundation for future MCP (Model Context Protocol) integration at the system level.

**Architecture:**
- **Frontend:** `system/desktop/apps/files.js` - AppRegistry-based app rendering (no iframes)
- **Backend:** `system/server/services/files.js` - Sandboxed filesystem service
- **API:** `system/server/os.js` - REST endpoints for file operations

**Key Features:**
- Dynamic sidebar - auto-populates from actual folder structure (no hardcoded paths)
- Single-admin OS mode - no userId required for file operations
- Sandboxed to admin's home folder (`aios/{preferredName}/`)
- Full CRUD: list, read, create, write, delete, rename
- WindowManager integration with draggable/resizable windows

**API Endpoints:**
```
GET  /api/files/list?path=    - List directory contents
GET  /api/files/read?path=    - Read file contents
GET  /api/files/info?path=    - Get file/folder metadata
POST /api/files/mkdir         - Create directory
POST /api/files/write         - Write file
POST /api/files/rename        - Rename/move item
DELETE /api/files/delete?path= - Delete item
```

**Files Created/Modified:**
- `system/desktop/apps/files.js` - Files app frontend with dynamic sidebar
- `system/server/services/files.js` - Admin filesystem functions
- `system/server/os.js` - File API routes (admin mode, no userId)

**MCP Integration (Future):**
The Files app establishes the filesystem layer that MCP servers will use to:
- Read/write configuration files
- Store agent memory and context
- Access user documents for RAG
- Manage tool outputs and artifacts

**Known Issue:**
Path validation in `validateAdminPath()` may fail on certain path formats. Needs debugging on live bare metal instance to see actual API responses.

---

#### ✅ System Folder Reorganization
**Status:** COMPLETE

Moved all core OS code into the `system/` folder for cleaner architecture and recovery mode access.

**New Structure:**
```
/Aios
├── system/                    ← ALL OS CODE
│   ├── server/                ← Express API server
│   │   ├── os.js              ← Main server entry
│   │   ├── routes/            ← API routes
│   │   ├── services/          ← Business logic
│   │   └── auth/              ← Auth handlers
│   ├── desktop/               ← UI frontend (modularized)
│   │   ├── desktop/           ← Desktop modules
│   │   ├── lock/              ← Lock screen modules
│   │   ├── settings/          ← Settings modules
│   │   ├── components/        ← Shared components
│   │   └── auth/              ← Auth modules
│   ├── electron/              ← Electron main process
│   │   ├── main.js
│   │   └── preload.js
│   ├── recovery/              ← Recovery mode terminal
│   │   └── boot.js
│   ├── config.js              ← System configuration
│   ├── constants.js           ← System constants (ROLES, COLLECTIONS)
│   ├── logger.js              ← Centralized logging
│   └── index.js               ← System module exports
├── pocketbase/                ← Database
├── apps/                      ← AIOS applications
├── aios/                      ← User data folders
└── package.json
```

---

#### ✅ Multi-Tenant Architecture
**Status:** COMPLETE

AIOS now supports two deployment modes with distinct user roles:

**Deployment Modes:**
| Mode | Description | Role |
|------|-------------|------|
| **Electron** | Desktop app for development/personal use | Admin |
| **Bare Metal** | Bootable USB/SSD OS | Admin (owner) + Tenants |

**User Roles:**
| Role | Path | Permissions | Use Case |
|------|------|-------------|----------|
| **Admin** | `/aios/{preferredName}/` | Full system access, settings, tenant management | Machine owner |
| **Tenant** | `/aios/tenants/{userId}/` | Sandboxed environment, own apps/data | Guest users |

**Path Architecture:**
```
/aios/
├── Matthew/                   ← Admin (preferredName-based)
│   ├── documents/
│   ├── downloads/
│   ├── projects/
│   └── .config/
│
└── tenants/                   ← Tenant sandbox
    ├── abc123def456/          ← Tenant 1 (UUID-based)
    │   ├── documents/
    │   └── .config/
    └── xyz789ghi012/          ← Tenant 2
        └── ...
```

---

#### ✅ Modular Frontend Architecture
**Status:** COMPLETE

Split monolithic JavaScript files into focused, maintainable modules.

**Desktop Modules (`system/desktop/desktop/`):**
- `state.js` - Global state management (APPS, currentApp, user)
- `session.js` - Session initialization and user loading
- `apps.js` - App grid rendering and launching
- `dock.js` - Dock rendering with running app indicators
- `header.js` - Header/user menu with dropdown
- `titlebar.js` - Electron window controls
- `browser.js` - Embedded browser toolbar
- `activity.js` - Recent activity panel
- `index.js` - Main entry point orchestration

**Lock Modules (`system/desktop/lock/`):**
- `state.js` - Lock screen state
- `clock.js` - Time display
- `unlock.js` - Password verification
- `actions.js` - Switch Profile, Restart, Shutdown
- `index.js` - Main entry point

**Settings Modules (`system/desktop/settings/`):**
- `state.js` - Settings state
- `data.js` - User data loading
- `navigation.js` - Panel navigation
- `clock.js` - Header clock
- `panels/system.js` - System settings panel
- `panels/profile.js` - Profile settings panel
- `panels/storage.js` - Storage settings panel
- `panels/about.js` - About panel
- `index.js` - Main entry point

**Shared Components (`system/desktop/components/`):**
- `titlebar.js` - Reusable titlebar component
- `window-controls.js` - Minimize/maximize/close buttons
- `modal.js` - Reusable modal system
- `index.js` - Component exports

---

#### ✅ Recovery Mode Terminal
**Status:** COMPLETE

New recovery mode for system diagnostics and emergency repairs.

**Launch:** `npm run recovery`

**Available Commands:**
| Command | Description |
|---------|-------------|
| `help` | Show available commands |
| `status` | System status (paths, PocketBase, database) |
| `ls` | List system folder contents |
| `clear-db` | Clear PocketBase database (fresh start) |
| `clear-session` | Clear Electron session data |
| `start-pb` | Start PocketBase server manually |
| `start-server` | Start Express server manually |
| `exit` | Exit recovery mode |

**Recovery Mode Features:**
- Direct access to system folder
- PocketBase management
- Server diagnostics
- Emergency repairs
- Beautiful terminal UI with colors

---

#### ✅ Modular Auth Structure
**Status:** COMPLETE

Server-side auth split into focused handlers:

**Auth Handlers (`system/server/auth/`):**
- `first-boot.js` - First boot detection
- `register.js` - User registration
- `login.js` - User authentication
- `verify.js` - Phone/email verification
- `unlock.js` - Lock screen unlock
- `user.js` - User info retrieval
- `logout.js` - Session termination

---

### Files Modified

**Package.json:**
```json
{
  "main": "system/electron/main.js",
  "scripts": {
    "start": "electron .",
    "start:web": "node system/server/os.js",
    "dev": "electron . --dev",
    "server": "node system/server/os.js",
    "bare": "node system/server/os.js",
    "recovery": "node system/recovery/boot.js"
  }
}
```

**Electron Main (`system/electron/main.js`):**
- Updated paths for pocketbase (`../../pocketbase`)
- Updated server CWD to AIOS root

**Server (`system/server/os.js`):**
- Updated BrowserApp path (`../../apps/browser`)
- Updated assets path (`../../assets`)
- Added static routes for modular desktop subfolders

**Desktop HTML Files:**
- `desktop.html` - Now loads modular scripts
- `lock.html` - Now loads modular scripts
- `settings.html` - Now loads modular scripts

---

### npm Commands

```bash
# Start AIOS (Electron)
npm start

# Development mode (with DevTools)
npm run dev

# Web server only
npm run server

# Recovery mode terminal
npm run recovery
```

---

## V1.3.0 - Bare Metal Boot & Simplified Lock Screen

### Overview

Rebased AIOS from StarterNode codebase. Prepared for bare metal deployment on bootable USB. Simplified lock screen to password-only authentication (removed PIN). Fixed PocketBase data persistence issue.

---

### What's New

#### ✅ Bare Metal Boot Configuration
**Status:** COMPLETE

Created full bare metal boot infrastructure for running AIOS directly from USB/SSD.

**Files Created:**
- `kernel/index.js` - Bare metal entry point that loads Node.js server
- `config/init.sh` - Boot script (starts PocketBase, Node kernel, Chromium kiosk)
- `config/shutdown.sh` - Clean shutdown script
- `config/aios.conf` - Configuration file for bare metal settings
- `build-aios.sh` - USB image builder script (creates bootable Linux image)

**Boot Sequence:**
```
BIOS → GRUB → Linux Kernel → Systemd → X11/Openbox → init.sh
  └→ PocketBase (:8090)
  └→ Node kernel (:8080)
  └→ Chromium kiosk → localhost:8080/splash
```

---

#### ✅ Password-Only Lock Screen
**Status:** COMPLETE

Simplified lock screen to password-only authentication. Removed all PIN logic.

**Removed:**
- PIN keypad (numeric pad UI)
- PIN/Password toggle buttons
- PIN setup modal
- PIN verification endpoint usage
- All PIN-related state management

**Kept:**
- Password input with unlock button
- Clock display (time + date)
- User avatar and name
- Switch Profile button
- Restart button (restored)
- Shutdown button with confirmation modal

**Visual:**
```
┌─────────────────────────────────────────────────────────────────┐
│                                             [─][□][×]           │
│                                                                 │
│                          18:35                                  │
│                  Tuesday, December 17                           │
│                                                                 │
│              ┌─────────────────────────────────┐                │
│              │         ╭───────╮               │                │
│              │         │   M   │               │                │
│              │         ╰───────╯               │                │
│              │         Matthew                 │                │
│              │                                 │                │
│              │     [  ••••••••  ] [→]          │  ← Password    │
│              │                                 │                │
│              └─────────────────────────────────┘                │
│                                                                 │
│       [Switch Profile]    [Restart]    [Shut Down]              │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

#### ✅ PocketBase Data Persistence Fix
**Status:** COMPLETE

Fixed critical bug where PocketBase data was not persisting between restarts.

**Root Cause:** PocketBase spawn was missing `--dir` flag, causing data to be stored in WAL (Write-Ahead Log) only and not committed to the specified data directory.

**Fix in `electron/main.js`:**
```javascript
pocketbaseProcess = spawn(pocketbasePath, [
  'serve',
  `--http=0.0.0.0:${POCKETBASE_PORT}`,
  `--dir=${pbDataDir}`  // THIS WAS MISSING
]);
```

---

#### ✅ File Structure Cleanup
**Status:** COMPLETE

Extracted inline styles and scripts to external files for cleaner codebase.

**New Files:**
- `desktop/splash.css` - Splash screen styles (extracted from inline)
- `desktop/particles.js` - Shared particle animation system

**Updated:**
- `desktop/splash.html` - Now links to external CSS
- `desktop/auth.html` - Now uses shared particles.js
- `desktop/lock.html` - Now uses shared particles.js

---

### Files Modified

**Lock Screen (Simplified):**
- `desktop/lock.html` - Removed PIN elements, password-only form
- `desktop/lock.css` - Simplified styles (no keypad)
- `desktop/lock.js` - Removed all PIN logic (~220 lines vs ~607 lines)

**Electron:**
- `electron/main.js` - Added `--dir` flag for PocketBase, added Restart handler

**New Bare Metal Files:**
- `kernel/index.js` - Bare metal entry point
- `config/init.sh` - Boot script
- `config/shutdown.sh` - Shutdown script
- `config/aios.conf` - Configuration
- `build-aios.sh` - USB image builder

**Documentation:**
- `README.md` - Updated with bare metal instructions and architecture

---

### Removed Features

- **PIN unlock** - Removed entirely (password-only for now)
- **PIN setup modal** - No longer needed
- **PIN/Password toggle** - Single authentication method
- **verify-pin endpoint** - Not used by lock screen

---

### Bug Fixes

1. **PocketBase data not persisting** - Fixed: Added `--dir` flag to PocketBase spawn
2. **PIN kept asking to recreate** - Fixed: Removed PIN entirely, password-only
3. **Restart button missing** - Fixed: Re-added to lock screen actions

---

## V1.2.0 - PIN/Password Separation & Lock Screen Redesign

### Overview

Major lock screen redesign with full-screen immersive UI, explicit PIN/Password toggle (no auto-detect), and proper separation of concerns between PIN and Password authentication.

**Note:** PIN functionality was removed in V1.3.0. This version is historical reference.

---

### What's New

#### ✅ Full-Screen Lock Screen Redesign
**Status:** COMPLETE

Complete visual overhaul with immersive full-screen layout.

**Visual:**
```
┌─────────────────────────────────────────────────────────────────┐
│                                             [─][□][×]           │
│                                                                 │
│                          18:35                                  │
│                  Tuesday, December 16                           │
│                                                                 │
│              ┌─────────────────────────────────┐                │
│              │         ╭───────╮               │                │
│              │         │   M   │               │                │
│              │         ╰───────╯               │                │
│              │         Matthew                 │                │
│              │                                 │                │
│              │     [PIN]  [Password]           │  ← Toggle      │
│              │                                 │                │
│              │     [  ••••  ] [→]              │                │
│              │                                 │                │
│              │  [+ Set up PIN for quick unlock]│                │
│              └─────────────────────────────────┘                │
│                                                                 │
│           [Switch Profile]         [Shut Down]                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

**Design Features:**
- Large time display (120px) at top center
- Glass-morphism user card floating in center
- Animated floating orbs (purple/green) background
- Particle animation system
- Balanced input/button proportions
- OS-style bottom action bar

---

#### ✅ PIN/Password Separation
**Status:** COMPLETE

**Critical Design Principle:** PIN and Password are NEVER interchangeable.

**Explicit Toggle:**
- User MUST select PIN or Password before entering credentials
- No auto-detection - prevents confusion about which method is being used

**Separate API Endpoints:**
```
POST /api/auth/verify-pin
  - PIN ONLY verification (no password fallback)
  - Returns: { valid, error }

POST /api/auth/verify-password
  - Password ONLY verification (no PIN fallback)
  - Returns: { valid }
```

**Why This Matters:**
- PIN = Quick unlock for active sessions
- Password = Full authentication for sensitive operations
- Future: AI permission prompts will use PIN
- Future: Sudo-like elevated commands will use PIN
- System shutdown = clears session (requires password on next launch)

---

#### ✅ Session Persistence Model
**Status:** COMPLETE

| Action | Session | Next Launch |
|--------|---------|-------------|
| **X (Close window)** | Preserved | Lock screen (PIN or Password) |
| **Lock** | Preserved | Lock screen |
| **Switch Profile** | Preserved | Auth screen |
| **Shut Down** | **Cleared** | Auth screen (Password required) |

**Key Insight:** X button = soft close (like locking your computer). Shut Down = hard termination (like logging out).

---

#### ✅ PIN Setup Flow
**Status:** COMPLETE

Users can set up PIN directly from lock screen if no PIN exists.

**Flow:**
1. "Set up PIN for quick unlock" link appears if no PIN
2. Modal opens with PIN entry + confirmation
3. PIN saved to PocketBase
4. Toggle switches to PIN mode
5. After setup, PIN can only be changed in Settings

---

#### ✅ Stale Session Detection
**Status:** COMPLETE

Automatically detects when user doesn't exist in database and redirects to auth.

**Behavior:**
- If userId from Electron session doesn't exist in PocketBase
- Clears stale session automatically
- Redirects to auth for fresh registration/login

---

### Files Modified

**Lock Screen:**
- `desktop/lock.html` - Full-screen layout with time at top, glass card
- `desktop/lock.css` - Complete redesign with balanced proportions
- `desktop/lock.js` - PIN/Password toggle, stale session handling

**Server:**
- `server/routes/auth.js` - Added `/verify-pin` endpoint, improved `/verify-password`
- `server/services/auth.js` - Added `verifyPin()` method with strict separation

**Electron:**
- `electron/main.js` - `goToAuth` no longer clears session (for Switch Profile)
- `electron/preload.js` - Added `system.shutdown()` method

---

### Removed Features

- **Restart button** - Removed from lock screen (Electron restart not reliable)

---

## V1.1.0 - Lock Screen & Session Security

### Overview

Added session lock capability with PIN/password unlock, user menu dropdown, and 3-layer security architecture for AIOS.

---

### What's New

#### ✅ Lock Screen System
**Status:** COMPLETE

Lock screen for authenticated users - preserves session while securing the desktop.

**Files Created:**
- `desktop/lock.html` - Lock screen UI with avatar, clock, unlock form
- `desktop/lock.css` - Spiritual tech styling matching auth screens
- `desktop/lock.js` - Unlock logic with PIN/password verification

---

#### ✅ User Menu Dropdown
**Status:** COMPLETE

Desktop header now has user menu dropdown with Lock, Settings, Account, and Log Out.

**Files Modified:**
- `desktop/desktop.html` - Added dropdown menu structure
- `desktop/desktop.css` - Dropdown styling
- `desktop/desktop.js` - Menu toggle, button handlers

**Menu Items:**
- **Settings** - Opens Settings app (coming soon)
- **Account** - Opens account management (coming soon)
- **Lock** - Navigates to lock screen (session preserved)
- **Log Out** - Clears session, returns to auth

---

#### ✅ PIN Unlock System
**Status:** COMPLETE

Users can set a 4-6 digit PIN for quick unlock from lock screen.

**Files Modified:**
- `server/routes/auth.js` - Added PIN routes
- `server/services/auth.js` - Added PIN methods
- `pocketbase/pb_migrations/1734300000_extend_users.js` - Added PIN fields

**PocketBase Schema Additions:**
- `lock_pin` - Stores PIN (text, max 128 chars for future hashing)
- `lock_pin_enabled` - Boolean flag for PIN unlock enabled

---

#### ✅ Electron Integration
**Status:** COMPLETE

**Files Modified:**
- `electron/main.js` - Added goToLock IPC handler, lock route loading
- `electron/preload.js` - Exposed goToLock to renderer

**IPC Handlers:**
```javascript
ipcMain.handle('auth:goToLock', async () => {
  mainWindow.loadURL(`http://localhost:${SERVER_PORT}/lock/`);
  return { success: true };
});
```

---

#### ✅ Server Routes
**Status:** COMPLETE

**Files Modified:**
- `server/os.js` - Added /lock route serving lock.html

---

### 3-Layer Security Model

AIOS implements a 3-layer security architecture:

**Layer 1: Basic Auth**
- Email + Password at registration/login
- PocketBase handles password hashing
- JWT tokens for session

**Layer 2: Risk Detection (Behind Scenes)**
- IP tracking for suspicious activity
- Device fingerprinting (future)
- Triggers step-up auth when risk detected

**Layer 3: Step-Up Auth**
- **Phone SMS** (costs money) - Used for registration verification
- **Email 2FA** (free) - Used for risk-based challenges
- PIN unlock for trusted devices

**Session States:**
| State | Action | Result |
|-------|--------|--------|
| Lock | Click Lock in menu | Goes to lock screen, session preserved |
| Unlock | Enter PIN/password | Returns to desktop |
| Logout | Click Log Out | Session cleared, goes to auth |

---

### Files Summary

**New Files:**
```
desktop/
├── lock.html        ← Lock screen UI
├── lock.css         ← Lock screen styling
└── lock.js          ← Unlock logic
```

**Modified Files:**
```
desktop/desktop.html  ← User dropdown menu
desktop/desktop.css   ← Dropdown styles
desktop/desktop.js    ← Lock/logout handlers
server/os.js          ← /lock route
server/routes/auth.js ← PIN routes, verify-unlock
server/services/auth.js ← PIN methods, verifyUnlock
electron/main.js      ← goToLock handler
electron/preload.js   ← goToLock exposed
pocketbase/pb_migrations/1734300000_extend_users.js ← PIN fields
```

---

### Bug Fixes (December 16)

1. **Login dropping into phone verification** - Fixed: Login now trusts registration verification, goes straight to desktop
2. **Duplicate SMS codes on registration** - Fixed: Only sends SMS if phone not already verified in pre-registration
3. **"Welcome Demo" instead of user name** - Fixed: Desktop reads preferredName from session
4. **Stale session on lock screen** - Fixed: Detects "User not found", clears session, redirects to auth

---

## V1.0.0 - AIOS First Launch Experience

### Overview

**AIOS by StarterNode** - Agentic Operating System. Premium desktop application with stunning first-launch experience, multi-step authentication wizard, and double verification (phone + email) to prevent free trial abuse.

**Vision:** Users download from starternode.com → open AIOS → 5 seconds later they're amazed.

---

### What's Been Built

#### ✅ PHASE 1: Dramatic Splash Screen
**Status:** COMPLETE

The "wow factor" first impression - 5 seconds of pure drama.

**Files Created:**
- `desktop/splash.html` - Full-screen dramatic splash

**Splash Screen Features:**
- Pure black background (#000000) - dramatic
- StarterNode logo with dual animated spinning rings (purple/green)
- "AIOS" in gradient text with shimmer animation
- "Agentic Operating System" tagline
- "v1.0" version indicator
- Animated loading dots
- Custom window controls (minimize, maximize, close)
- 5-second duration before transitioning to auth

**Visual:**
```
┌─────────────────────────────────────────────┐
│                    [─][□][×]                │
│                                             │
│              ╭──────────╮                   │
│              │  ◐  ◑   │  ← spinning rings │
│              │   🟣    │  ← logo           │
│              ╰──────────╯                   │
│                                             │
│              A  I  O  S                     │
│        Agentic Operating System             │
│                 v1.0                        │
│                                             │
│               ● ● ●                         │
│                                             │
└─────────────────────────────────────────────┘
```

---

#### ✅ PHASE 2: Spiritual Tech Auth Background
**Status:** COMPLETE

Moving, vibing, spiritual tech feel on the auth screens.

**Background Elements:**
- 3 floating blurred orbs (purple/green) that drift and pulse
- Animated particle system (50 particles with connection lines)
- Radial gradient overlays that shift
- Subtle grid pattern that pulses
- All using StarterNode color palette (#440DC3 purple, #00bf63 green)

---

#### ✅ PHASE 3: Multi-Step Auth Wizard
**Status:** COMPLETE

Premium Apple-like registration flow spread across 4 steps.

**Files Created:**
- `desktop/auth.html` - Multi-step wizard UI
- `desktop/auth.css` - Spiritual tech styling with animations
- `desktop/auth.js` - Form handling, validation, API calls

**Registration Flow (4 Steps):**
```
STEP 1: "What's your name?"
├── Full Name input
├── "What should we call you?" (auto-fills from first name)
└── [Continue]

STEP 2: "Verify your phone"
├── Phone Number input (auto-formats to +1 (XXX) XXX-XXXX)
├── [Send Code] button
├── ─── switches inline to ───
├── 6-digit code input
├── [Change] [Verify] buttons
└── "Didn't receive it? Resend code"

STEP 3: "Add your email"
├── Email input
├── "For account recovery and notifications"
└── [Continue]

STEP 4: "Create a password"
├── Password input (min 8 chars)
└── [Create Account]
```

**UX Features:**
- Progress dots at bottom (4 dots)
- Smooth fade animations between steps
- Real-time validation with error messages
- Loading spinners on buttons
- Auto-focus on first input
- Enter key navigation
- Phone verification happens INLINE (not separate page)

---

#### ✅ PHASE 4: Custom Window Controls
**Status:** COMPLETE

StarterNode design language for window chrome.

**Window Controls:**
- Minimize (─) - single line
- Maximize (□) - rounded rectangle
- Close (×) - X shape
- Hover: Purple accent (#8b5cf6)
- Close hover: Red background (#e81123)
- Draggable title bar area

---

#### ✅ PHASE 5: Electron Integration
**Status:** COMPLETE

**Files Modified:**
- `electron/main.js` - Splash → Auth → Desktop flow
- `electron/preload.js` - Window control APIs

**Electron Features:**
- App maximizes on first load
- Black background during launch
- 5-second splash minimum duration
- Frameless window with custom controls
- Session storage (file-based, electron-store v8+ is ESM-only)
- IPC handlers for auth, browser, window controls

---

#### ✅ PHASE 6: Server Auth Routes
**Status:** COMPLETE

**Files Created:**
- `server/routes/auth.js` - Registration, login, verification endpoints
- `server/services/auth.js` - PocketBase integration
- `server/services/twilio.js` - SMS verification service

**API Endpoints:**
```
POST /api/auth/register
  - Create user with name, preferredName, email, phone, password
  - Returns: userId, token

POST /api/auth/login
  - Authenticate with email/password
  - Returns: token, user data

POST /api/auth/verify/send-sms
  - Generate 6-digit code
  - Store in memory (pre-registration flow)
  - Send via Twilio Messaging Service
  - 10-minute expiration

POST /api/auth/verify/check-sms
  - Validate code against phone
  - 3 attempt limit
  - Returns: success/verified
```

**Pre-Registration Verification:**
- Codes stored in memory Map (not database) during registration
- Allows phone verification BEFORE account creation
- Phone is verified → user creates account → account marked as verified

---

#### 🔧 PHASE 7: Twilio Integration
**Status:** NEEDS AUTH TOKEN UPDATE

**Configuration (from OPERATIONS/15_CONFIGS/TWILIO_CONFIG.md):**
```env
TWILIO_ENABLED=true
TWILIO_MESSAGING_SERVICE_SID=MG789611b871a2d73ef75059242df8d0f4
TWILIO_CAMPAIGN_SID=CMa34fc918e8d58a516079214ef1e05543
```

**Message Template (approved):**
```
StarterNode: Your verification code is {code}. This code expires in 10 minutes.
```

**Current Issue:**
- Twilio returning 401 "Authenticate" error
- Auth token may have been rotated in Twilio console
- Need to get fresh auth token from https://console.twilio.com

**To Fix:**
1. Log into Twilio console
2. Copy fresh Auth Token
3. Update `.env` file: `TWILIO_AUTH_TOKEN=<new_token>`
4. Restart app

---

### Files Summary

**New Files Created:**
```
desktop/
├── splash.html      ← Dramatic black splash with spinning logo
├── auth.html        ← 4-step registration wizard
├── auth.css         ← Spiritual tech background + styling
└── auth.js          ← Form handling, inline phone verification

server/
├── routes/
│   └── auth.js      ← Registration, login, verification endpoints
└── services/
    ├── auth.js      ← PocketBase user management
    └── twilio.js    ← SMS verification via approved campaign
```

**Modified Files:**
```
electron/main.js     ← Splash → Auth flow, maximize on start, black bg
electron/preload.js  ← Window control APIs (already had auth APIs)
.env                 ← Twilio credentials
```

---

### Anti-Abuse Protection

| Check | Implementation | Status |
|-------|----------------|--------|
| **Phone unique** | E.164 format, PocketBase unique constraint | ✅ |
| **Phone verified** | Twilio SMS, 6-digit code | 🔧 Needs token |
| **Email unique** | PocketBase unique constraint | ✅ |
| **Email verified** | PocketBase built-in (Phase 2) | ⬜ TODO |
| **3 attempt limit** | In-memory counter per phone | ✅ |
| **10 min expiry** | Timestamp check | ✅ |
| **Rate limiting** | In-memory Map clears on verify | ✅ |

**Result:** Same person cannot create multiple accounts to farm free tokens.

---

### Next Steps

1. **Fix Twilio Auth Token** - Get fresh token from console
2. **Test Full Registration Flow** - End to end
3. **Email Verification** - PocketBase requestVerification()
4. **Desktop Welcome** - Show "Welcome, {preferredName}"
5. **Session Persistence** - Skip auth if already verified

---

### Visual Design Language

**Colors (from tokens.css):**
- Primary Purple: #440DC3 → #8b5cf6 gradient
- Accent Green: #00bf63
- Background: #09090b (near black)
- Surface: #18181b
- Text: #fafafa (primary), #a1a1aa (secondary)

**Animations:**
- Orb float: 18-25s ease-in-out infinite
- Gradient shift: 15s ease-in-out infinite
- Particle connections: Real-time canvas
- Grid pulse: 8s ease-in-out infinite
- Step transitions: 0.3s fade

---

### Commands

```bash
# Start AIOS (Electron)
npm start

# Development mode (with DevTools)
npm start -- --dev

# Kill stuck processes
killall -9 node electron
fuser -k 8080/tcp
```

---

## Previous Versions

See bottom of file for V10.0.0 (Electron Edition), V9.x (Terminal Integration), etc.

---

*Last Updated: December 15, 2025*

---

## V10.0.0 - Agentic OS (Electron Edition)

### Overview

**The World's First Agentic Operating System** - Major milestone release that transforms StarterNode into a native Electron desktop application with embedded browser support.

### Why Electron?

The web-based approach had limitations:
- Google/Cloudflare rejected headless browsers (AVP couldn't login)
- VNC streaming added latency and complexity
- No persistent browser sessions across app restarts

The Electron solution provides:
- Native desktop application experience
- Real browser sessions (BrowserView) that bypass detection
- Persistent cookies/storage with `persist:aos-browser` partition
- Sessions shared with AVP for automated workflows
- Custom frameless window with AOS title bar

### New Architecture

```
+---------------------------------------------------------------+
|                    ELECTRON MAIN PROCESS                      |
|                                                               |
|  +---------------------+     +-------------------------+      |
|  |   BrowserWindow     |     |   Express Server        |      |
|  |   (frameless)       |     |   (child process)       |      |
|  |                     |     |   port 8080             |      |
|  +---------------------+     +-------------------------+      |
|                              +-------------------------+      |
|                              |   BrowserView           |      |
|                              |   (embedded browser)    |      |
|                              |   persist:aos-browser   |      |
|                              +-------------------------+      |
+---------------------------------------------------------------+
```

### Files Created

| File | Purpose |
|------|---------|
| `electron/main.js` | Electron main process (BrowserWindow, BrowserView, IPC) |
| `electron/preload.js` | IPC bridge exposing `window.aos` API |
| `apps/browser/index.js` | Browser app launcher |

### Files Modified

| File | Changes |
|------|---------|
| `package.json` | Added Electron deps, renamed to "agentic-os" |
| `desktop/desktop.html` | Added AOS title bar, browser toolbar |
| `desktop/desktop.css` | Title bar styles, browser toolbar styles |
| `desktop/desktop.js` | Title bar controls, browser functions, clock |
| `server/os.js` | Rebranded to AOS, added browser API routes |
| `cockpit/server/services/avp/browser-agent.js` | Connect to AOS Browser first |

### Key Features

1. **Custom Title Bar**
   - AOS logo and branding
   - Real-time clock
   - WiFi/battery status icons
   - Window controls (minimize, maximize, close)
   - Draggable (-webkit-app-region: drag)

2. **Embedded Browser (BrowserView)**
   - Real browser engine (not headless)
   - Persistent sessions survive app restarts
   - Custom toolbar (back, forward, refresh, URL bar, close)
   - Sessions shared with AVP via remote debug port 9222

3. **Desktop Apps**
   - Cockpit (website builder with AI agents)
   - Browser (embedded BrowserView)
   - Settings (coming soon)

4. **AI Agents**
   - Nitya (Sales Engineer)
   - Brahman (Builder/Coder)
   - Autumn (Marketing Director)

### Commands

```bash
# Start AOS (Electron)
npm start

# Development mode (with DevTools)
npm run dev

# Web-only mode (no Electron)
npm run start:web
```

### Technical Details

- **Electron:** v39.2.7
- **Port:** 8080 (Express server spawned by Electron)
- **Session Partition:** `persist:aos-browser`
- **Window:** Frameless, 1400x900 default, 1024x768 minimum

### Rebranding

- "StarterNode OS" → "Agentic OS (AOS)" → "AIOS by StarterNode"
- Tagline: "Agentic Operating System"
- Company: StarterNode LLC

---

*Previous versions (V9.x and earlier) archived for reference*
