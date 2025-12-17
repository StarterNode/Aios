/**
 * AIOS Settings - Storage Panel
 * Storage usage display
 */

const SettingsPanelStorage = {
  /**
   * Render storage panel
   */
  render() {
    const quota = SettingsState.userProfile?.storageQuota || 0;
    const used = SettingsState.userProfile?.storageUsed || 0;

    const storageUsed = document.getElementById('storageUsed');
    const storageTotal = document.getElementById('storageTotal');
    const storageAvailable = document.getElementById('storageAvailable');
    const storagePercent = document.getElementById('storagePercent');
    const storageRing = document.getElementById('storageRing');

    if (storageUsed) storageUsed.textContent = this.formatBytes(used);
    if (storageTotal) storageTotal.textContent = quota === 0 ? 'Unlimited' : this.formatBytes(quota);
    if (storageAvailable) storageAvailable.textContent = quota === 0 ? 'Unlimited' : this.formatBytes(quota - used);

    // Update ring
    const percent = quota === 0 ? 0 : Math.round((used / quota) * 100);
    if (storagePercent) storagePercent.textContent = `${percent}%`;

    // Animate ring (283 is circumference of r=45 circle)
    if (storageRing) {
      const offset = 283 - (283 * percent / 100);
      storageRing.style.strokeDashoffset = offset;
      storageRing.style.stroke = 'var(--primary-600)';
    }

    // Render folder list
    this.renderFolderList();
  },

  /**
   * Format bytes to human readable
   */
  formatBytes(bytes) {
    if (bytes === 0) return 'Unlimited';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  /**
   * Render folder list
   */
  renderFolderList() {
    const folderList = document.getElementById('folderList');
    if (!folderList) return;

    const folders = ['Documents', 'Downloads', 'Desktop', 'Pictures', 'Projects'];

    folderList.innerHTML = folders.map(folder => `
      <div class="folder-item">
        <i data-lucide="folder" class="icon"></i>
        <span>${folder}</span>
      </div>
    `).join('');

    if (window.lucide) lucide.createIcons();
  }
};

window.SettingsPanelStorage = SettingsPanelStorage;
