/**
 * AIOS Auth - Tenant Flow (With Phone Verification)
 */

const TenantFlow = {
  setup() {
    const fullNameInput = document.getElementById('fullName');
    const preferredNameInput = document.getElementById('preferredName');
    const phoneInput = document.getElementById('phone');
    const verificationCodeInput = document.getElementById('verificationCode');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const passwordConfirmInput = document.getElementById('passwordConfirm');

    const phoneSection = document.getElementById('phoneSection');
    const codeSection = document.getElementById('codeSection');

    // Step 1: Name
    document.getElementById('step1Next')?.addEventListener('click', () => {
      const fullName = fullNameInput.value.trim();
      const preferredName = preferredNameInput.value.trim();

      if (fullName.length < 2) {
        fullNameInput.classList.add('error');
        AuthNav.showError('Please enter your full name');
        return;
      }

      if (preferredName.length < 1) {
        preferredNameInput.classList.add('error');
        AuthNav.showError('Please enter what we should call you');
        return;
      }

      AuthState.formData.fullName = fullName;
      AuthState.formData.preferredName = preferredName;

      fullNameInput.classList.remove('error');
      preferredNameInput.classList.remove('error');
      AuthNav.showStep(2);
    });

    // Step 2: Phone
    document.getElementById('step2Back')?.addEventListener('click', () => AuthNav.showStep(1));

    // Send code
    document.getElementById('sendCodeBtn')?.addEventListener('click', async () => {
      const phone = phoneInput.value.trim();
      const phoneDigits = phone.replace(/\D/g, '');

      if (phoneDigits.length < 11) {
        phoneInput.classList.add('error');
        AuthNav.showError('Please enter a valid phone number');
        return;
      }

      phoneInput.classList.remove('error');
      AuthState.formData.phone = AuthHelpers.toE164(phone);

      const btn = document.getElementById('sendCodeBtn');
      btn.classList.add('loading');
      btn.disabled = true;

      try {
        const response = await fetch(`${AuthState.API_BASE}/api/auth/verify/send-sms`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: AuthState.formData.phone })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to send code');
        }

        phoneSection.style.display = 'none';
        codeSection.style.display = 'block';
        verificationCodeInput.focus();

      } catch (error) {
        console.error('Send code error:', error);
        AuthNav.showError(error.message);
      } finally {
        btn.classList.remove('loading');
        btn.disabled = false;
      }
    });

    // Change phone
    document.getElementById('changePhoneBtn')?.addEventListener('click', () => {
      codeSection.style.display = 'none';
      phoneSection.style.display = 'block';
      verificationCodeInput.value = '';
      phoneInput.focus();
    });

    // Resend code
    document.getElementById('resendCodeBtn')?.addEventListener('click', async (e) => {
      e.preventDefault();

      try {
        const response = await fetch(`${AuthState.API_BASE}/api/auth/verify/send-sms`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: AuthState.formData.phone })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Failed to resend code');
        }

        document.getElementById('codeHint').textContent = 'New code sent!';
        setTimeout(() => {
          document.getElementById('codeHint').textContent = 'Check your phone for the code';
        }, 3000);

      } catch (error) {
        AuthNav.showError(error.message);
      }
    });

    // Verify code
    document.getElementById('verifyCodeBtn')?.addEventListener('click', async () => {
      const code = verificationCodeInput.value.trim();

      if (code.length !== 6) {
        verificationCodeInput.classList.add('error');
        AuthNav.showError('Please enter the 6-digit code');
        return;
      }

      verificationCodeInput.classList.remove('error');

      const btn = document.getElementById('verifyCodeBtn');
      btn.classList.add('loading');
      btn.disabled = true;

      try {
        const response = await fetch(`${AuthState.API_BASE}/api/auth/verify/check-sms`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: AuthState.formData.phone, code })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Invalid code');
        }

        AuthState.phoneVerified = true;
        AuthNav.showStep(3);

      } catch (error) {
        console.error('Verify code error:', error);
        AuthNav.showError(error.message);
      } finally {
        btn.classList.remove('loading');
        btn.disabled = false;
      }
    });

    // Step 3: Email
    document.getElementById('step3Back')?.addEventListener('click', () => {
      codeSection.style.display = 'none';
      phoneSection.style.display = 'block';
      verificationCodeInput.value = '';
      AuthNav.showStep(2);
    });

    document.getElementById('step3Next')?.addEventListener('click', () => {
      const email = emailInput.value.trim().toLowerCase();

      if (!AuthHelpers.isValidEmail(email)) {
        emailInput.classList.add('error');
        AuthNav.showError('Please enter a valid email');
        return;
      }

      AuthState.formData.email = email;
      emailInput.classList.remove('error');
      AuthNav.showStep(4);
    });

    // Step 4: Password
    document.getElementById('step4Back')?.addEventListener('click', () => AuthNav.showStep(3));

    document.getElementById('createAccount')?.addEventListener('click', async () => {
      const password = passwordInput.value;
      const passwordConfirm = passwordConfirmInput.value;

      if (password.length < 8) {
        passwordInput.classList.add('error');
        AuthNav.showError('Password must be at least 8 characters');
        return;
      }

      if (password !== passwordConfirm) {
        passwordConfirmInput.classList.add('error');
        AuthNav.showError('Passwords do not match');
        return;
      }

      AuthState.formData.password = password;
      passwordInput.classList.remove('error');
      passwordConfirmInput.classList.remove('error');

      const btn = document.getElementById('createAccount');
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
            phone: AuthState.formData.phone,
            password: AuthState.formData.password,
            phoneVerified: AuthState.phoneVerified
          })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Registration failed');
        }

        if (AuthState.isElectron) {
          await window.aios.auth.setSession({
            token: data.token,
            userId: data.user.id,
            email: data.user.email,
            preferredName: data.user.preferredName,
            isVerified: AuthState.phoneVerified
          });

          await window.aios.auth.goToDesktop();
        } else {
          window.location.href = '/desktop/';
        }

      } catch (error) {
        console.error('Registration error:', error);
        AuthNav.showError(error.message);
      } finally {
        btn.classList.remove('loading');
        btn.disabled = false;
      }
    });
  }
};

// Make available globally
window.TenantFlow = TenantFlow;
