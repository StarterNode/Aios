/**
 * AIOS Settings - Clock
 * Topbar clock display
 */

const SettingsClock = {
  interval: null,

  /**
   * Start the clock
   */
  start() {
    this.update();
    this.interval = setInterval(() => this.update(), 1000);
  },

  /**
   * Update clock display
   */
  update() {
    const clock = document.getElementById('topbarClock');
    if (clock) {
      const now = new Date();
      const hours = now.getHours().toString().padStart(2, '0');
      const mins = now.getMinutes().toString().padStart(2, '0');
      clock.textContent = `${hours}:${mins}`;
    }
  }
};

window.SettingsClock = SettingsClock;
