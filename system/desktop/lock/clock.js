/**
 * AIOS Lock Screen - Clock
 * Time and date display
 */

const LockClock = {
  interval: null,

  /**
   * Start the clock
   */
  start() {
    this.update();
    this.interval = setInterval(() => this.update(), 1000);
  },

  /**
   * Stop the clock
   */
  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  },

  /**
   * Update clock display
   */
  update() {
    const lockTime = document.getElementById('lockTime');
    const lockDate = document.getElementById('lockDate');

    if (!lockTime || !lockDate) return;

    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const mins = now.getMinutes().toString().padStart(2, '0');
    lockTime.textContent = `${hours}:${mins}`;

    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    lockDate.textContent = now.toLocaleDateString('en-US', options);
  }
};

window.LockClock = LockClock;
