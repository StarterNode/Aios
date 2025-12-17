/**
 * StarterNode OS - Boot Sequence
 *
 * Flow:
 * 1. Show splash screen (minimum 3 seconds)
 * 2. Check auth status in background
 * 3. Redirect to desktop (if auth) or onboarding (if not)
 */

const MINIMUM_SPLASH_TIME = 3000; // 3 seconds minimum
const AUTH_TIMEOUT = 5000; // 5 second timeout for auth check

async function boot() {
  console.log('[StarterNode OS] Booting...');

  const startTime = Date.now();

  // Check auth status in background
  const authPromise = checkAuth();

  // Wait for minimum splash time
  const minTimePromise = sleep(MINIMUM_SPLASH_TIME);

  // Wait for both: minimum time AND auth check
  const [authStatus] = await Promise.all([
    Promise.race([
      authPromise,
      sleep(AUTH_TIMEOUT).then(() => ({ authenticated: false, timeout: true }))
    ]),
    minTimePromise
  ]);

  const elapsed = Date.now() - startTime;
  console.log(`[StarterNode OS] Boot complete in ${elapsed}ms`);
  console.log('[StarterNode OS] Auth status:', authStatus);

  // Fade out and redirect
  const bootScreen = document.querySelector('.boot-screen');
  bootScreen.classList.add('fade-out');

  await sleep(500); // Wait for fade animation

  if (authStatus.authenticated) {
    console.log('[StarterNode OS] Redirecting to desktop...');
    window.location.href = '/desktop';
  } else {
    console.log('[StarterNode OS] Redirecting to onboarding...');
    // Go to auth for login/registration
    window.location.href = '/auth';
  }
}

async function checkAuth() {
  try {
    const response = await fetch('/api/auth/status', {
      credentials: 'include'
    });

    if (response.ok) {
      return await response.json();
    }

    return { authenticated: false };
  } catch (error) {
    console.log('[StarterNode OS] Auth check failed:', error.message);
    return { authenticated: false, error: error.message };
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Start boot sequence when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
