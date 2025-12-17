#!/bin/bash
# ============================================
# AIOS Build Script
# Creates a bootable SanDisk USB image
# ============================================
#
# Usage:
#   ./build-aios.sh              # Build image only
#   ./build-aios.sh --flash /dev/sdX   # Build and flash to USB
#
# Requirements:
#   - sudo access
#   - debootstrap, squashfs-tools, grub-pc-bin, xorriso
#   - ~16GB free disk space
#
# ============================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log() { echo -e "${BLUE}[AIOS]${NC} $1"; }
success() { echo -e "${GREEN}[OK]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

# Config
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BUILD_DIR="/tmp/aios-build"
IMAGE_NAME="aios-1.0.0.img"
IMAGE_SIZE="8G"
UBUNTU_VERSION="jammy"  # 22.04 LTS

# Parse args
FLASH_DEVICE=""
while [[ $# -gt 0 ]]; do
    case $1 in
        --flash)
            FLASH_DEVICE="$2"
            shift 2
            ;;
        *)
            error "Unknown option: $1"
            ;;
    esac
done

# Check root
if [[ $EUID -ne 0 ]]; then
    error "This script must be run as root (sudo ./build-aios.sh)"
fi

# Check dependencies
log "Checking dependencies..."
for cmd in debootstrap mksquashfs grub-mkrescue xorriso; do
    if ! command -v $cmd &> /dev/null; then
        warn "$cmd not found, installing..."
        apt-get update && apt-get install -y debootstrap squashfs-tools grub-pc-bin grub-efi-amd64-bin xorriso
    fi
done
success "Dependencies OK"

# Clean previous build
log "Cleaning previous build..."
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR"/{rootfs,iso/{boot/grub,live}}

# ============================================
# PHASE 1: Create minimal Ubuntu rootfs
# ============================================
log "Creating Ubuntu rootfs (this takes a while)..."
debootstrap --arch=amd64 --variant=minbase "$UBUNTU_VERSION" "$BUILD_DIR/rootfs" http://archive.ubuntu.com/ubuntu

# Mount special filesystems
mount --bind /dev "$BUILD_DIR/rootfs/dev"
mount --bind /proc "$BUILD_DIR/rootfs/proc"
mount --bind /sys "$BUILD_DIR/rootfs/sys"

# Chroot and install packages
log "Installing packages in chroot..."
chroot "$BUILD_DIR/rootfs" /bin/bash << 'CHROOTEOF'
# Set up apt sources
cat > /etc/apt/sources.list << 'APTEOF'
deb http://archive.ubuntu.com/ubuntu jammy main restricted universe
deb http://archive.ubuntu.com/ubuntu jammy-updates main restricted universe
deb http://archive.ubuntu.com/ubuntu jammy-security main restricted universe
APTEOF

apt-get update

# Install essentials (with dev tools for Claude Code)
DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
    linux-image-generic \
    systemd \
    systemd-sysv \
    dbus \
    network-manager \
    wpasupplicant \
    sudo \
    ca-certificates \
    curl \
    wget \
    xorg \
    xinit \
    openbox \
    chromium-browser \
    pulseaudio \
    alsa-utils \
    # Dev tools for Claude Code access
    openssh-server \
    git \
    tmux \
    nano \
    vim \
    htop \
    # Python (for various tools)
    python3 \
    python3-pip

# Enable SSH
systemctl enable ssh

# Install Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# Create aios user
useradd -m -s /bin/bash aios
echo "aios:aios" | chpasswd
usermod -aG sudo,audio,video aios

# Auto-login setup
mkdir -p /etc/systemd/system/getty@tty1.service.d
cat > /etc/systemd/system/getty@tty1.service.d/autologin.conf << 'AUTOEOF'
[Service]
ExecStart=
ExecStart=-/sbin/agetty --autologin aios --noclear %I $TERM
AUTOEOF

# X auto-start on login
cat > /home/aios/.bash_profile << 'BASHEOF'
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
    startx
fi
BASHEOF

# Openbox autostart (legacy fallback - systemd preferred)
mkdir -p /home/aios/.config/openbox
cat > /home/aios/.config/openbox/autostart << 'OBEOF'
# Start AIOS (fallback if systemd services not running)
if ! systemctl is-active --quiet aios-kernel; then
    /aios/config/init.sh &
fi
OBEOF

# Set up tmux to start on boot (for AI terminal access)
cat >> /home/aios/.bash_profile << 'TMUXEOF'

# Ensure tmux session exists for AI access
if [ -z "$TMUX" ] && command -v tmux &> /dev/null; then
    tmux has-session -t aios 2>/dev/null || tmux new-session -d -s aios
fi
TMUXEOF

chown -R aios:aios /home/aios

# Clean up
apt-get clean
rm -rf /var/lib/apt/lists/*
CHROOTEOF

success "Base system installed"

# ============================================
# PHASE 2: Copy AIOS application
# ============================================
log "Copying AIOS application..."
mkdir -p "$BUILD_DIR/rootfs/aios"

# Copy the application (excluding node_modules, we'll reinstall)
rsync -av --exclude='node_modules' \
    --exclude='.git' \
    --exclude='*.log' \
    "$SCRIPT_DIR/" "$BUILD_DIR/rootfs/aios/"

# Install npm dependencies in chroot
chroot "$BUILD_DIR/rootfs" /bin/bash << 'NPMEOF'
cd /aios
npm install --production
chown -R aios:aios /aios
NPMEOF

# Create runtime directories
mkdir -p "$BUILD_DIR/rootfs/aios/runtime/logs"
mkdir -p "$BUILD_DIR/rootfs/aios/runtime/browser-profile"
mkdir -p "$BUILD_DIR/rootfs/aios/data/users"
mkdir -p "$BUILD_DIR/rootfs/aios/data/brahman"
mkdir -p "$BUILD_DIR/rootfs/aios/data/pocketbase"
mkdir -p "$BUILD_DIR/rootfs/aios/config"

# Copy default configs
cp "$SCRIPT_DIR/config/defaults/providers.json" "$BUILD_DIR/rootfs/aios/config/providers.json"

# Copy and install systemd services
log "Installing systemd services..."
cp "$SCRIPT_DIR/config/systemd/"*.service "$BUILD_DIR/rootfs/etc/systemd/system/"
chroot "$BUILD_DIR/rootfs" /bin/bash << 'SYSTEMDEOF'
systemctl enable aios-pocketbase
systemctl enable aios-kernel
systemctl enable aios-tmux
# Chromium service enabled after graphical target is ready
systemctl enable aios-chromium
SYSTEMDEOF

# Download PocketBase
log "Downloading PocketBase..."
mkdir -p "$BUILD_DIR/rootfs/aios/system/pocketbase"
curl -L "https://github.com/pocketbase/pocketbase/releases/download/v0.22.0/pocketbase_0.22.0_linux_amd64.zip" \
    -o /tmp/pocketbase.zip
unzip -o /tmp/pocketbase.zip -d "$BUILD_DIR/rootfs/aios/system/pocketbase/"
chmod +x "$BUILD_DIR/rootfs/aios/system/pocketbase/pocketbase"

success "AIOS application copied"

# ============================================
# PHASE 3: Unmount and create squashfs
# ============================================
log "Unmounting chroot..."
umount "$BUILD_DIR/rootfs/dev" || true
umount "$BUILD_DIR/rootfs/proc" || true
umount "$BUILD_DIR/rootfs/sys" || true

log "Creating squashfs (this takes a while)..."
mksquashfs "$BUILD_DIR/rootfs" "$BUILD_DIR/iso/live/filesystem.squashfs" \
    -comp xz -b 1M -Xdict-size 100%

# Copy kernel and initrd
cp "$BUILD_DIR/rootfs/boot/vmlinuz-"* "$BUILD_DIR/iso/boot/vmlinuz"
cp "$BUILD_DIR/rootfs/boot/initrd.img-"* "$BUILD_DIR/iso/boot/initrd"

success "Squashfs created"

# ============================================
# PHASE 4: Create GRUB config and ISO
# ============================================
log "Creating GRUB configuration..."
cat > "$BUILD_DIR/iso/boot/grub/grub.cfg" << 'GRUBEOF'
set default=0
set timeout=3

menuentry "AIOS - Agentic Operating System" {
    linux /boot/vmlinuz boot=live quiet splash
    initrd /boot/initrd
}

menuentry "AIOS - Recovery Mode" {
    linux /boot/vmlinuz boot=live single
    initrd /boot/initrd
}
GRUBEOF

log "Creating bootable ISO..."
grub-mkrescue -o "$SCRIPT_DIR/$IMAGE_NAME" "$BUILD_DIR/iso" \
    -- -volid "AIOS" 2>/dev/null

success "ISO created: $SCRIPT_DIR/$IMAGE_NAME"

# ============================================
# PHASE 5: Flash to USB (if requested)
# ============================================
if [ -n "$FLASH_DEVICE" ]; then
    if [ ! -b "$FLASH_DEVICE" ]; then
        error "Device $FLASH_DEVICE not found"
    fi
    
    warn "This will ERASE ALL DATA on $FLASH_DEVICE"
    echo "Device info:"
    lsblk "$FLASH_DEVICE"
    echo ""
    read -p "Type 'yes' to continue: " confirm
    
    if [ "$confirm" != "yes" ]; then
        error "Aborted"
    fi
    
    log "Flashing to $FLASH_DEVICE..."
    dd if="$SCRIPT_DIR/$IMAGE_NAME" of="$FLASH_DEVICE" bs=4M status=progress conv=fsync
    sync
    
    success "Flashed to $FLASH_DEVICE"
    echo ""
    echo "  Remove USB, insert into target machine, boot from USB."
    echo ""
fi

# Cleanup
log "Cleaning up..."
rm -rf "$BUILD_DIR"

echo ""
echo "============================================"
success "AIOS Build Complete!"
echo "============================================"
echo ""
echo "  Image: $SCRIPT_DIR/$IMAGE_NAME"
echo "  Size:  $(du -h "$SCRIPT_DIR/$IMAGE_NAME" | cut -f1)"
echo ""
echo "  To flash to USB:"
echo "    sudo ./build-aios.sh --flash /dev/sdX"
echo ""
