#!/bin/bash
# ============================================
# AIOS Boot Initialization Script
# Runs on bare metal startup
# ============================================

set -e

AIOS_ROOT="/aios"
LOG_FILE="/aios/runtime/logs/boot.log"

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

# Create runtime directories
mkdir -p "$AIOS_ROOT/runtime/logs"
mkdir -p "$AIOS_ROOT/runtime/browser-profile"
mkdir -p "$AIOS_ROOT/data/users"
mkdir -p "$AIOS_ROOT/data/brahman"

log "=== AIOS Boot Sequence Started ==="

# 1. Start PocketBase (auth database)
log "Starting PocketBase..."
if [ -f "$AIOS_ROOT/system/pocketbase/pocketbase" ]; then
    "$AIOS_ROOT/system/pocketbase/pocketbase" serve \
        --http="127.0.0.1:8090" \
        --dir="$AIOS_ROOT/data/pocketbase" \
        >> "$AIOS_ROOT/runtime/logs/pocketbase.log" 2>&1 &
    POCKETBASE_PID=$!
    echo $POCKETBASE_PID > "$AIOS_ROOT/runtime/pocketbase.pid"
    log "PocketBase started (PID: $POCKETBASE_PID)"
else
    log "WARNING: PocketBase binary not found, skipping..."
fi

# 2. Wait for PocketBase to be ready
sleep 2

# 3. Start Node.js kernel
log "Starting AIOS Kernel..."
cd "$AIOS_ROOT"
node kernel/index.js >> "$AIOS_ROOT/runtime/logs/kernel.log" 2>&1 &
KERNEL_PID=$!
echo $KERNEL_PID > "$AIOS_ROOT/runtime/kernel.pid"
log "AIOS Kernel started (PID: $KERNEL_PID)"

# 4. Wait for kernel to be ready
sleep 2

# 5. Start Chromium in kiosk mode
log "Starting Chromium kiosk..."
chromium-browser \
    --kiosk \
    --noerrdialogs \
    --disable-infobars \
    --disable-session-crashed-bubble \
    --disable-restore-session-state \
    --no-first-run \
    --start-maximized \
    --remote-debugging-port=9222 \
    --user-data-dir="$AIOS_ROOT/runtime/browser-profile" \
    "http://localhost:8080/splash" \
    >> "$AIOS_ROOT/runtime/logs/chromium.log" 2>&1 &
CHROMIUM_PID=$!
echo $CHROMIUM_PID > "$AIOS_ROOT/runtime/chromium.pid"
log "Chromium started (PID: $CHROMIUM_PID)"

log "=== AIOS Boot Complete ==="
log "Access: http://localhost:8080"

# Keep script running
wait
