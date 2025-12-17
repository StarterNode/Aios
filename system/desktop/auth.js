/**
 * AIOS Auth - Dual flow: Admin Setup (first boot) vs Tenant Registration
 */

const isElectron = window.aios !== undefined;
const API_BASE = '';

// State
let isFirstBoot = true;  // Will be determined on init
let currentStep = 'admin-1';
let phoneVerified = false;

// Form data (shared)
const formData = {
  fullName: '',
  preferredName: '',
  phone: '',
  email: '',
  password: ''
};

// DOM Elements
const steps = document.querySelectorAll('.auth-step');
const dots = document.querySelectorAll('.dot');
const progressDots = document.getElementById('progressDots');
const globalError = document.getElementById('globalError');

// ============================================
// INITIALIZATION - Detect First Boot
// ============================================

async function init() {
  console.log('[AIOS Auth] Initializing...');

  // Check if already authenticated
  if (isElectron) {
    try {
      const authenticated = await window.aios.auth.isAuthenticated();
      if (authenticated) {
        console.log('[AIOS Auth] Already authenticated, going to desktop');
        await window.aios.auth.goToDesktop();
        return;
      }
    } catch (e) {
      console.log('[AIOS Auth] Auth check failed:', e);
    }
  }

  // Check if this is first boot
  try {
    const response = await fetch(`${API_BASE}/api/auth/system/first-boot`);
    const data = await response.json();
    isFirstBoot = data.isFirstBoot;
    console.log('[AIOS Auth] First boot:', isFirstBoot);
  } catch (error) {
    console.log('[AIOS Auth] First boot check failed, assuming true');
    isFirstBoot = true;
  }

  // Show appropriate flow
  if (isFirstBoot) {
    // Admin setup - 3 steps, no phone verification
    document.querySelector('.tenant-only')?.classList.add('hidden');
    showStep('admin-1');
  } else {
    // Tenant registration - 4 steps with phone verification
    showStep(1);
  }

  // Setup event listeners
  setupAdminFlow();
  setupTenantFlow();
  setupLogin();
  setupAutoFill();
  setupEnterKey();
}

// ============================================
// STEP NAVIGATION
// ============================================

function showStep(step) {
  currentStep = step;

  steps.forEach(s => s.classList.remove('active'));

  const target = document.querySelector(`[data-step="${step}"]`);
  if (target) {
    target.classList.add('active');

    const firstInput = target.querySelector('input:not([style*="display: none"])');
    if (firstInput) setTimeout(() => firstInput.focus(), 100);
  }

  // Update progress dots
  if (step === 'login') {
    progressDots.classList.add('hidden');
  } else {
    progressDots.classList.remove('hidden');

    // Admin flow: steps admin-1, admin-2, admin-3 map to dots 1, 2, 3
    // Tenant flow: steps 1, 2, 3, 4 map to dots 1, 2, 3, 4
    let dotStep;
    if (typeof step === 'string' && step.startsWith('admin-')) {
      dotStep = parseInt(step.split('-')[1]);
    } else {
      dotStep = parseInt(step);
    }

    dots.forEach(dot => {
      const ds = parseInt(dot.dataset.step);
      dot.classList.remove('active', 'completed');
      if (ds === dotStep) {
        dot.classList.add('active');
      } else if (ds < dotStep) {
        dot.classList.add('completed');
      }
    });
  }

  globalError.textContent = '';
}

function showError(message) {
  globalError.textContent = message;
}

// ============================================
// ADMIN FLOW (First Boot - No Phone Verification)
// ============================================

function setupAdminFlow() {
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
      showError('Please enter your name');
      return;
    }

    if (preferredName.length < 1) {
      adminPreferredName.classList.add('error');
      showError('Please enter what we should call you');
      return;
    }

    formData.fullName = fullName;
    formData.preferredName = preferredName;

    adminFullName.classList.remove('error');
    adminPreferredName.classList.remove('error');
    showStep('admin-2');
  });

  // Step 2: Email
  document.getElementById('adminStep2Back')?.addEventListener('click', () => showStep('admin-1'));

  document.getElementById('adminStep2Next')?.addEventListener('click', () => {
    const email = adminEmail.value.trim().toLowerCase();

    if (!isValidEmail(email)) {
      adminEmail.classList.add('error');
      showError('Please enter a valid email');
      return;
    }

    formData.email = email;
    adminEmail.classList.remove('error');
    showStep('admin-3');
  });

  // Step 3: Password
  document.getElementById('adminStep3Back')?.addEventListener('click', () => showStep('admin-2'));

  document.getElementById('adminCreateAccount')?.addEventListener('click', async () => {
    const password = adminPassword.value;
    const passwordConfirm = adminPasswordConfirm.value;

    if (password.length < 8) {
      adminPassword.classList.add('error');
      showError('Password must be at least 8 characters');
      return;
    }

    if (password !== passwordConfirm) {
      adminPasswordConfirm.classList.add('error');
      showError('Passwords do not match');
      return;
    }

    formData.password = password;
    adminPassword.classList.remove('error');
    adminPasswordConfirm.classList.remove('error');

    const btn = document.getElementById('adminCreateAccount');
    btn.classList.add('loading');
    btn.disabled = true;

    try {
      // Register admin (no phone needed)
      const response = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.fullName,
          preferredName: formData.preferredName,
          email: formData.email,
          phone: '',  // No phone for admin
          password: formData.password,
          phoneVerified: true  // Admin doesn't need phone verification
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Setup failed');
      }

      console.log('[AIOS Auth] Admin account created:', data);

      // Store session and go to desktop
      if (isElectron) {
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
      showError(error.message);
    } finally {
      btn.classList.remove('loading');
      btn.disabled = false;
    }
  });
}

// ============================================
// TENANT FLOW (With Phone Verification)
// ============================================

function setupTenantFlow() {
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
      showError('Please enter your full name');
      return;
    }

    if (preferredName.length < 1) {
      preferredNameInput.classList.add('error');
      showError('Please enter what we should call you');
      return;
    }

    formData.fullName = fullName;
    formData.preferredName = preferredName;

    fullNameInput.classList.remove('error');
    preferredNameInput.classList.remove('error');
    showStep(2);
  });

  // Step 2: Phone
  document.getElementById('step2Back')?.addEventListener('click', () => showStep(1));

  // Send code
  document.getElementById('sendCodeBtn')?.addEventListener('click', async () => {
    const phone = phoneInput.value.trim();
    const phoneDigits = phone.replace(/\D/g, '');

    if (phoneDigits.length < 11) {
      phoneInput.classList.add('error');
      showError('Please enter a valid phone number');
      return;
    }

    phoneInput.classList.remove('error');
    formData.phone = toE164(phone);

    const btn = document.getElementById('sendCodeBtn');
    btn.classList.add('loading');
    btn.disabled = true;

    try {
      const response = await fetch(`${API_BASE}/api/auth/verify/send-sms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: formData.phone })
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
      showError(error.message);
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
      const response = await fetch(`${API_BASE}/api/auth/verify/send-sms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: formData.phone })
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
      showError(error.message);
    }
  });

  // Verify code
  document.getElementById('verifyCodeBtn')?.addEventListener('click', async () => {
    const code = verificationCodeInput.value.trim();

    if (code.length !== 6) {
      verificationCodeInput.classList.add('error');
      showError('Please enter the 6-digit code');
      return;
    }

    verificationCodeInput.classList.remove('error');

    const btn = document.getElementById('verifyCodeBtn');
    btn.classList.add('loading');
    btn.disabled = true;

    try {
      const response = await fetch(`${API_BASE}/api/auth/verify/check-sms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: formData.phone, code })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Invalid code');
      }

      phoneVerified = true;
      showStep(3);

    } catch (error) {
      console.error('Verify code error:', error);
      showError(error.message);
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
    showStep(2);
  });

  document.getElementById('step3Next')?.addEventListener('click', () => {
    const email = emailInput.value.trim().toLowerCase();

    if (!isValidEmail(email)) {
      emailInput.classList.add('error');
      showError('Please enter a valid email');
      return;
    }

    formData.email = email;
    emailInput.classList.remove('error');
    showStep(4);
  });

  // Step 4: Password
  document.getElementById('step4Back')?.addEventListener('click', () => showStep(3));

  document.getElementById('createAccount')?.addEventListener('click', async () => {
    const password = passwordInput.value;
    const passwordConfirm = passwordConfirmInput.value;

    if (password.length < 8) {
      passwordInput.classList.add('error');
      showError('Password must be at least 8 characters');
      return;
    }

    if (password !== passwordConfirm) {
      passwordConfirmInput.classList.add('error');
      showError('Passwords do not match');
      return;
    }

    formData.password = password;
    passwordInput.classList.remove('error');
    passwordConfirmInput.classList.remove('error');

    const btn = document.getElementById('createAccount');
    btn.classList.add('loading');
    btn.disabled = true;

    try {
      const response = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.fullName,
          preferredName: formData.preferredName,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          phoneVerified: phoneVerified
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      if (isElectron) {
        await window.aios.auth.setSession({
          token: data.token,
          userId: data.user.id,
          email: data.user.email,
          preferredName: data.user.preferredName,
          isVerified: phoneVerified
        });

        await window.aios.auth.goToDesktop();
      } else {
        window.location.href = '/desktop/';
      }

    } catch (error) {
      console.error('Registration error:', error);
      showError(error.message);
    } finally {
      btn.classList.remove('loading');
      btn.disabled = false;
    }
  });
}

// ============================================
// LOGIN
// ============================================

function setupLogin() {
  const loginEmailInput = document.getElementById('loginEmail');
  const loginPasswordInput = document.getElementById('loginPassword');

  document.getElementById('showLogin')?.addEventListener('click', (e) => {
    e.preventDefault();
    showStep('login');
  });

  document.getElementById('showRegister')?.addEventListener('click', (e) => {
    e.preventDefault();
    showStep(isFirstBoot ? 'admin-1' : 1);
  });

  document.getElementById('loginBtn')?.addEventListener('click', async () => {
    const email = loginEmailInput.value.trim().toLowerCase();
    const password = loginPasswordInput.value;

    if (!isValidEmail(email)) {
      loginEmailInput.classList.add('error');
      showError('Please enter a valid email');
      return;
    }

    if (password.length < 1) {
      loginPasswordInput.classList.add('error');
      showError('Please enter your password');
      return;
    }

    loginEmailInput.classList.remove('error');
    loginPasswordInput.classList.remove('error');

    const btn = document.getElementById('loginBtn');
    btn.classList.add('loading');
    btn.disabled = true;

    try {
      const response = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      if (isElectron) {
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
      showError(error.message);
    } finally {
      btn.classList.remove('loading');
      btn.disabled = false;
    }
  });
}

// ============================================
// HELPERS
// ============================================

function setupAutoFill() {
  // Tenant flow auto-fill
  const fullNameInput = document.getElementById('fullName');
  const preferredNameInput = document.getElementById('preferredName');

  fullNameInput?.addEventListener('input', (e) => {
    const fullName = e.target.value.trim();
    const firstName = fullName.split(' ')[0];
    if (preferredNameInput && !preferredNameInput.dataset.manuallyEdited) {
      preferredNameInput.value = firstName;
    }
  });

  preferredNameInput?.addEventListener('input', () => {
    preferredNameInput.dataset.manuallyEdited = 'true';
  });

  // Phone formatting
  const phoneInput = document.getElementById('phone');
  phoneInput?.addEventListener('input', (e) => {
    let value = e.target.value.replace(/\D/g, '');

    if (value.length > 0 && !value.startsWith('1')) {
      value = '1' + value;
    }

    if (value.length > 0) {
      let formatted = '+' + value.substring(0, 1);
      if (value.length > 1) {
        formatted += ' (' + value.substring(1, 4);
      }
      if (value.length > 4) {
        formatted += ') ' + value.substring(4, 7);
      }
      if (value.length > 7) {
        formatted += '-' + value.substring(7, 11);
      }
      e.target.value = formatted;
    }
  });
}

function setupEnterKey() {
  document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      const activeStep = document.querySelector('.auth-step.active');
      const stepId = activeStep?.dataset.step;

      // Admin flow
      if (stepId === 'admin-1') document.getElementById('adminStep1Next')?.click();
      else if (stepId === 'admin-2') document.getElementById('adminStep2Next')?.click();
      else if (stepId === 'admin-3') document.getElementById('adminCreateAccount')?.click();
      // Tenant flow
      else if (stepId === '1') document.getElementById('step1Next')?.click();
      else if (stepId === '2') {
        const codeSection = document.getElementById('codeSection');
        if (codeSection.style.display !== 'none') {
          document.getElementById('verifyCodeBtn')?.click();
        } else {
          document.getElementById('sendCodeBtn')?.click();
        }
      }
      else if (stepId === '3') document.getElementById('step3Next')?.click();
      else if (stepId === '4') document.getElementById('createAccount')?.click();
      else if (stepId === 'login') document.getElementById('loginBtn')?.click();
    }
  });
}

function toE164(phone) {
  return '+' + phone.replace(/\D/g, '');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function setupPasswordToggles() {
  document.querySelectorAll('.password-toggle').forEach(toggle => {
    toggle.addEventListener('click', () => {
      const targetId = toggle.dataset.target;
      const input = document.getElementById(targetId);
      const eyeIcon = toggle.querySelector('.eye-icon');
      const eyeOffIcon = toggle.querySelector('.eye-off-icon');

      if (input.type === 'password') {
        input.type = 'text';
        eyeIcon.style.display = 'none';
        eyeOffIcon.style.display = 'block';
      } else {
        input.type = 'password';
        eyeIcon.style.display = 'block';
        eyeOffIcon.style.display = 'none';
      }
    });
  });
}

// ============================================
// INIT
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  init();
  setupPasswordToggles();
});
