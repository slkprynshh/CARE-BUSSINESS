/**
 * NIST SP 800-63B & OWASP-aligned authentication validation helpers.
 * - Minimum 15 characters for password-only authentication.
 * - Supports passphrases of 64+ characters (up to 128).
 * - Zero arbitrary uppercase/lowercase/symbol composition rules.
 * - Rejects common/compromised passwords without external API leaks.
 */

export const PASSWORD_MIN_LENGTH = 15;
export const PASSWORD_MAX_LENGTH = 128;

const COMMON_COMPROMISED_SUBSTRINGS = new Set([
  'password1234567',
  'password12345678',
  '123456789012345',
  '1234567890123456',
  'qwertyuiopasdfg',
  'letmein12345678',
  'welcome12345678',
  'iloveyou1234567',
  'admin1234567890',
  'changeme1234567',
  'styliq123456789',
  'passwordpassword',
  'aaaaaaaaaaaaaaaa',
]);

export interface PasswordValidationResult {
  valid: boolean;
  error?: string;
  strengthLabel: 'Too short' | 'Weak' | 'Good' | 'Strong';
}

export function validateEmail(raw: string): { valid: boolean; normalized: string; error?: string } {
  const normalized = raw.trim().toLowerCase();
  if (!normalized) {
    return { valid: false, normalized, error: 'Please enter your email address.' };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(normalized)) {
    return { valid: false, normalized, error: 'Please enter a valid email address.' };
  }
  return { valid: true, normalized };
}

export function validatePassword(password: string, email?: string): PasswordValidationResult {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return {
      valid: false,
      strengthLabel: 'Too short',
      error: `Use at least ${PASSWORD_MIN_LENGTH} characters (a memorable passphrase works best).`,
    };
  }

  if (password.length > PASSWORD_MAX_LENGTH) {
    return {
      valid: false,
      strengthLabel: 'Weak',
      error: `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`,
    };
  }

  const lower = password.toLowerCase();
  const emailLocal = email ? email.trim().toLowerCase().split('@')[0] : '';

  if (COMMON_COMPROMISED_SUBSTRINGS.has(lower)) {
    return {
      valid: false,
      strengthLabel: 'Weak',
      error: 'This passphrase is too common. Choose a less predictable phrase.',
    };
  }

  if (/^(.)\1+$/.test(password)) {
    return {
      valid: false,
      strengthLabel: 'Weak',
      error: 'Avoid repeating the same character.',
    };
  }

  if (emailLocal && emailLocal.length >= 4 && lower.includes(emailLocal)) {
    return {
      valid: false,
      strengthLabel: 'Weak',
      error: 'Avoid using your email name inside your password.',
    };
  }

  if (password.length >= 24) {
    return { valid: true, strengthLabel: 'Strong' };
  }
  return { valid: true, strengthLabel: 'Good' };
}

/**
 * Prevents open redirects on /auth/callback and post-login navigation.
 */
export function isSafeRedirectPath(target: string | null | undefined): boolean {
  if (!target) return false;
  if (!target.startsWith('/')) return false;
  if (target.startsWith('//')) return false;
  if (target.includes('\\')) return false;
  return true;
}

export function getSafeRedirectPath(target: string | null | undefined, fallback = '/'): string {
  return isSafeRedirectPath(target) ? (target as string) : fallback;
}
