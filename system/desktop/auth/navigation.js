/**
 * AIOS Auth - Step Navigation
 */

const AuthNav = {
  steps: null,
  dots: null,
  progressDots: null,
  globalError: null,

  init() {
    this.steps = document.querySelectorAll('.auth-step');
    this.dots = document.querySelectorAll('.dot');
    this.progressDots = document.getElementById('progressDots');
    this.globalError = document.getElementById('globalError');
  },

  showStep(step) {
    AuthState.currentStep = step;

    this.steps.forEach(s => s.classList.remove('active'));

    const target = document.querySelector(`[data-step="${step}"]`);
    if (target) {
      target.classList.add('active');

      const firstInput = target.querySelector('input:not([style*="display: none"])');
      if (firstInput) setTimeout(() => firstInput.focus(), 100);
    }

    // Update progress dots
    if (step === 'login') {
      this.progressDots.classList.add('hidden');
    } else {
      this.progressDots.classList.remove('hidden');

      let dotStep;
      if (typeof step === 'string' && step.startsWith('admin-')) {
        dotStep = parseInt(step.split('-')[1]);
      } else {
        dotStep = parseInt(step);
      }

      this.dots.forEach(dot => {
        const ds = parseInt(dot.dataset.step);
        dot.classList.remove('active', 'completed');
        if (ds === dotStep) {
          dot.classList.add('active');
        } else if (ds < dotStep) {
          dot.classList.add('completed');
        }
      });
    }

    this.globalError.textContent = '';
  },

  showError(message) {
    this.globalError.textContent = message;
  }
};

// Make available globally
window.AuthNav = AuthNav;
