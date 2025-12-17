/**
 * AIOS Auth - State Management
 */

const AuthState = {
  isElectron: window.aios !== undefined,
  API_BASE: '',
  isFirstBoot: true,
  currentStep: 'admin-1',
  phoneVerified: false,

  formData: {
    fullName: '',
    preferredName: '',
    phone: '',
    email: '',
    password: ''
  },

  reset() {
    this.currentStep = 'admin-1';
    this.phoneVerified = false;
    this.formData = {
      fullName: '',
      preferredName: '',
      phone: '',
      email: '',
      password: ''
    };
  }
};

// Make available globally for other modules
window.AuthState = AuthState;
