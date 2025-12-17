/**
 * AIOS Auth - Admin Flow (First Boot - No Phone Verification)
 */

const AdminFlow = {
  setup() {
    const adminFullName = document.getElementById('adminFullName');
    const adminPreferredName = document.getElementById('adminPreferredName');
    const adminEmail = document.getElementById('adminEmail');
    const adminPassword = document.getElementById('adminPassword');
    const adminPasswordConfirm = document.getElementById('adminPasswordConfirm');

    // Auto-fill preferred name from full name
    adminFullName?.addEventListener('input', (e) => {
      const fullName = e.target.value.trim();
      const firstName = fullName.split(' ')[0];
      if (adminPreferredName && !adminPreferredName.dataset.manuallyEdited) {
        adminPreferredName.value = firstName;
      }
    });

    adminPreferredName?.addEventListener('input', () => {
      adminPreferredName.dataset.manuallyEdited = 'true';
    });

    // Step 1: Name
    document.getElementById('adminStep1Next')?.addEventListener('click', () => {
      const fullName = adminFullName.value.trim();
      const preferredName = adminPreferredName.value.trim();

      if (fullName.length < 2) {
        adminFullName.classList.add('error');
        AuthNav.showError('Please enter your name');
        return;
      }

      if (preferredName.length < 1) {
        adminPreferredName.classList.add('error');
        AuthNav.showError('Please enter what we should call you');
        return;
      }

      AuthState.formData.fullName = fullName;
      AuthState.formData.preferredName = preferredName;

      adminFullName.classList.remove('error');
      adminPreferredName.classList.remove('error');
      AuthNav.showStep('admin-2');
    });

    // Step 2: Email
    document.getElementById('adminStep2Back')?.addEventListener('click', () => AuthNav.showStep('admin-1'));

    document.getElementById('adminStep2Next')?.addEventListener('click', () => {
      const email = adminEmail.value.trim().toLowerCase();

      if (!AuthHelpers.isValidEmail(email)) {
        adminEmail.classList.add('error');
        AuthNav.showError('Please enter a valid email');
        return;
      }

      AuthState.formData.email = email;
      adminEmail.classList.remove('error');
      AuthNav.showStep('admin-3');
    });

    // Step 3: Password
    document.getElementById('adminStep3Back')?.addEventListener('click', () => AuthNav.showStep('admin-2'));

    document.getElementById('adminCreateAccount')?.addEventListener('click', async () => {
      const password = adminPassword.value;
      const passwordConfirm = adminPasswordConfirm.value;

      if (password.length < 8) {
        adminPassword.classList.add('error');
        AuthNav.showError('Password must be at least 8 characters');
        return;
      }

      if (password !== passwordConfirm) {
        adminPasswordConfirm.classList.add('error');
        AuthNav.showError('Passwords do not match');
        return;
      }

      AuthState.formData.password = password;
      adminPassword.classList.remove('error');
      adminPasswordConfirm.classList.remove('error');

      const btn = document.getElementById('adminCreateAccount');
      btn.classList.add('loading');
      btn.disabled = true;

      try {
        const response = await fetch(`${AuthState.API_BASE}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: AuthState.formData.fullName,
            preferredName: AuthState.formData.preferredName,
            email: AuthState.formData.email,
            phone: '',
            password: AuthState.formData.password,
            phoneVerified: true
          })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Setup failed');
        }

        console.log('[AIOS Auth] Admin account created:', data);

        if (AuthState.isElectron) {
          await window.aios.auth.setSession({
            token: data.token,
            userId: data.user.id,
            email: data.user.email,
            preferredName: data.user.preferredName,
            isVerified: true
          });

          await window.aios.auth.goToDesktop();
        } else {
          window.location.href = '/desktop/';
        }

      } catch (error) {
        console.error('[AIOS Auth] Admin setup error:', error);
        AuthNav.showError(error.message);
      } finally {
        btn.classList.remove('loading');
        btn.disabled = false;
      }
    });
  }
};

// Make available globally
window.AdminFlow = AdminFlow;
