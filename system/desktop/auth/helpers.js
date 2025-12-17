/**
 * AIOS Auth - Helper Functions
 */

const AuthHelpers = {
  toE164(phone) {
    return '+' + phone.replace(/\D/g, '');
  },

  isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },

  setupAutoFill() {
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
  },

  setupEnterKey() {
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
  },

  setupPasswordToggles() {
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
};

// Make available globally
window.AuthHelpers = AuthHelpers;
