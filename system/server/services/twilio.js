/**
 * AIOS Twilio Service
 * SMS verification via approved 2FA campaign
 *
 * From OPERATIONS/15_CONFIGS/TWILIO_CONFIG.md
 */

const twilio = require('twilio');

class TwilioService {
  constructor() {
    // Use credentials from .env
    this.accountSid = process.env.TWILIO_ACCOUNT_SID;
    this.authToken = process.env.TWILIO_AUTH_TOKEN;
    this.enabled = process.env.TWILIO_ENABLED === 'true';

    if (this.enabled && this.accountSid && this.authToken) {
      this.client = twilio(this.accountSid, this.authToken);
    } else {
      console.warn('[Twilio] Service disabled or credentials missing');
      this.client = null;
    }

    // Use the approved Messaging Service SID (not individual phone number)
    this.messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;
  }

  /**
   * Generate 6-digit verification code
   */
  generateVerificationCode() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * Send verification code via SMS
   * Uses approved message template from TWILIO_CONFIG.md
   */
  async sendVerificationCode(phoneNumber, code) {
    if (!this.client) {
      console.log('[Twilio] Service disabled - code would be:', code);
      return { success: true, messageSid: 'disabled', code };
    }

    try {
      // Approved message template
      const message = await this.client.messages.create({
        body: `StarterNode: Your verification code is ${code}. This code expires in 10 minutes.`,
        messagingServiceSid: this.messagingServiceSid,
        to: phoneNumber
      });

      console.log('[Twilio] Verification SMS sent:', message.sid);
      return { success: true, messageSid: message.sid };

    } catch (error) {
      console.error('[Twilio] SMS Error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Format phone number to E.164
   */
  formatPhone(phone) {
    // Remove all non-digits
    const digits = phone.replace(/\D/g, '');

    // Add + prefix if missing
    if (digits.startsWith('1') && digits.length === 11) {
      return '+' + digits;
    } else if (digits.length === 10) {
      return '+1' + digits;
    }

    return '+' + digits;
  }
}

module.exports = new TwilioService();
