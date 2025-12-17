/**
 * AIOS Auth - Login Flow
 */

const LoginFlow = {
  setup() {
    const loginEmailInput = document.getElementById('loginEmail');
    const loginPasswordInput = document.getElementById('loginPassword');

    document.getElementById('showLogin')?.addEventListener('click', (e) => {
      e.preventDefault();
      AuthNav.showStep('login');
    });

    document.getElementById('showRegister')?.addEventListener('click', (e) => {
      e.preventDefault();
      AuthNav.showStep(AuthState.isFirstBoot ? 'admin-1' : 1);
    });

    document.getElementById('loginBtn')?.addEventListener('click', async () => {
      const email = loginEmailInput.value.trim().toLowerCase();
      const password = loginPasswordInput.value;

      if (!AuthHelpers.isValidEmail(email)) {
        loginEmailInput.classList.add('error');
        AuthNav.showError('Please enter a valid email');
        return;
      }

      if (password.length < 1) {
        loginPasswordInput.classList.add('error');
        AuthNav.showError('Please enter your password');
        return;
      }

      loginEmailInput.classList.remove('error');
      loginPasswordInput.classList.remove('error');

      const btn = document.getElementById('loginBtn');
      btn.classList.add('loading');
      btn.disabled = true;

      try {
        const response = await fetch(`${AuthState.API_BASE}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Login failed');
        }

        if (AuthState.isElectron) {
          await window.aios.auth.setSession({
            token: data.token,
            userId: data.user.id,
            email: data.user.email,
            preferredName: data.user.preferredName || data.user.name,
            isVerified: true
          });

          await window.aios.auth.goToDesktop();
        } else {
          window.location.href = '/desktop/';
        }

      } catch (error) {
        console.error('Login error:', error);
        AuthNav.showError(error.message);
      } finally {
        btn.classList.remove('loading');
        btn.disabled = false;
      }
    });
  }
};

// Make available globally
window.LoginFlow = LoginFlow;
