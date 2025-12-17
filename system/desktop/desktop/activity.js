/**
 * AIOS Desktop - Activity
 * Recent activity feed
 */

const DesktopActivity = {
  /**
   * Render recent activity list
   */
  async render() {
    const list = document.getElementById('activityList');
    if (!list) return;

    try {
      const response = await fetch('/api/recent-activity');
      const activities = await response.json();

      if (!activities || activities.length === 0) {
        list.innerHTML = `
          <div class="empty-state">
            <i data-lucide="inbox" class="sn-icon sn-icon--2xl sn-icon--muted"></i>
            <p>No recent activity</p>
            <p class="hint">Start using an app to see activity here</p>
          </div>
        `;
        DesktopApps.refreshIcons();
        return;
      }

      list.innerHTML = activities.map(activity => `
        <div class="activity-item" onclick="DesktopActivity.resume('${activity.id}')">
          <div class="activity-icon" style="background: ${DesktopState.APPS[activity.app]?.iconBg || '#999'}">
            <i data-lucide="${DesktopState.APPS[activity.app]?.icon || 'file'}" class="sn-icon"></i>
          </div>
          <div class="activity-details">
            <div class="activity-title">${activity.title}</div>
            <div class="activity-time">${activity.timeAgo}</div>
          </div>
        </div>
      `).join('');

      DesktopApps.refreshIcons();
    } catch (error) {
      console.log('[AIOS Desktop] Failed to load activity');
    }
  },

  /**
   * Resume an activity
   */
  resume(activityId) {
    console.log(`[AIOS Desktop] Resuming activity: ${activityId}`);
    // TODO: Implement activity resume
  }
};

window.DesktopActivity = DesktopActivity;
