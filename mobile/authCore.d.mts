export const PASSWORD_MIN_LENGTH: number;
export const PASSWORD_MAX_LENGTH: number;

export function validateEmail(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
}

export function validatePassword(
  password: string,
  email?: string,
): {
  valid: boolean;
  strengthLabel: "Too short" | "Weak" | "Good" | "Strong";
  error?: string;
}

export function validateRegistrationInput(input: {
  email: string;
  password: string;
  confirmPassword: string;
  isAdultConfirmed: boolean;
  acceptedTerms: boolean;
}): {
  valid: boolean;
  email?: string;
  reason?: string;
  error?: string;
}

export function isSafeRedirectPath(target: string | null | undefined): boolean;
export function getSafeRedirectPath(target: string | null | undefined, fallback?: string): string;

export const ROUTE_TO_PAGE: Record<string, string>;
export const PAGE_TO_ROUTE: Record<string, string>;
export const PROTECTED_PAGES: Set<string>;
