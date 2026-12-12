import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

/**
 * Auth capability flags derived strictly from public runtime config.
 * Unconfigured social providers are NEVER rendered as active buttons.
 */
export const AUTH_CONFIG = {
  supabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
  googleEnabled:
    Boolean(supabaseUrl && supabaseAnonKey) &&
    import.meta.env.VITE_AUTH_GOOGLE_ENABLED === 'true',
  appleEnabled:
    Boolean(supabaseUrl && supabaseAnonKey) &&
    import.meta.env.VITE_AUTH_APPLE_ENABLED === 'true',
  guestEnabled: import.meta.env.VITE_AUTH_GUEST_ENABLED !== 'false',
  supportEmail: (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined) || 'support@example.com',
  privacyEmail: (import.meta.env.VITE_PRIVACY_EMAIL as string | undefined) || 'privacy@example.com',
  legalEntityName:
    (import.meta.env.VITE_LEGAL_ENTITY_NAME as string | undefined) ||
    '[FOUNDER_OR_COMPANY_LEGAL_NAME]',
} as const;

let cachedClient: SupabaseClient | null = null;

/**
 * Returns an official Supabase client ONLY when public URL & anon key are configured.
 * Uses PKCE flow for OAuth and email callbacks. Never accepts a service_role key.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!AUTH_CONFIG.supabaseConfigured) return null;
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        flowType: 'pkce',
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}
