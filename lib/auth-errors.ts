import type { Dict } from './i18n-shared';

export const AUTH_ERROR_KEYS = {
  invalid_credentials: 'auth.errors.invalid_credentials',
  email_taken: 'auth.errors.email_taken',
  weak_password: 'auth.errors.weak_password',
  invalid_email: 'auth.errors.invalid_email',
  email_not_confirmed: 'auth.errors.email_not_confirmed',
  rate_limited: 'auth.errors.rate_limited',
  signup_disabled: 'auth.errors.signup_disabled',
  missing_fields: 'auth.errors.missing_fields',
  not_configured: 'auth.notConfigured',
  check_email: 'auth.checkEmail',
  unknown: 'auth.errors.unknown',
} as const satisfies Record<string, keyof Dict>;

export type AuthErrorCode = keyof typeof AUTH_ERROR_KEYS;

export function isAuthErrorCode(value: string | undefined): value is AuthErrorCode {
  return Boolean(value && value in AUTH_ERROR_KEYS);
}

/** Maps a Supabase auth error onto one of our own codes, so no vendor wording reaches the UI. */
export function mapAuthError(error: { code?: string; message?: string; status?: number } | null): AuthErrorCode {
  if (!error) return 'unknown';
  const code = (error.code ?? '').toLowerCase();
  const message = (error.message ?? '').toLowerCase();

  if (code === 'invalid_credentials' || message.includes('invalid login credentials')) return 'invalid_credentials';
  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) return 'email_not_confirmed';
  if (code === 'user_already_exists' || code === 'email_exists' || message.includes('already registered')) return 'email_taken';
  if (code === 'weak_password' || message.includes('password should be at least')) return 'weak_password';
  if (code === 'email_address_invalid' || message.includes('invalid email')) return 'invalid_email';
  if (code === 'signup_disabled' || message.includes('signups not allowed')) return 'signup_disabled';
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || error.status === 429) return 'rate_limited';
  return 'unknown';
}
