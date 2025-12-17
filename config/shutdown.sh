#!/bin/bash
# ============================================
# AIOS Shutdown Script
# Gracefully stops all services
# ============================================

AIOS_ROOT="/aios"

echo "Shutting down AIOS..."

# Stop Chromium
if [ -f "$AIOS_ROOT/runtime/chromium.pid" ]; then
    kill $(cat "$AIOS_ROOT/runtime/chromium.pid") 2>/dev/null
    rm "$AIOS_ROOT/runtime/chromium.pid"
    echo "Chromium stopped"
fi

# Stop Node kernel
if [ -f "$AIOS_ROOT/runtime/kernel.pid" ]; then
    kill $(cat "$AIOS_ROOT/runtime/kernel.pid") 2>/dev/null
    rm "$AIOS_ROOT/runtime/kernel.pid"
    echo "Kernel stopped"
fi

# Stop PocketBase
if [ -f "$AIOS_ROOT/runtime/pocketbase.pid" ]; then
    kill $(cat "$AIOS_ROOT/runtime/pocketbase.pid") 2>/dev/null
    rm "$AIOS_ROOT/runtime/pocketbase.pid"
    echo "PocketBase stopped"
fi

echo "AIOS shutdown complete"
