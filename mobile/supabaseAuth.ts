import { createClient, type Session, type SupabaseClient, type User } from "@supabase/supabase-js";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || "";
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || "";

export const AUTH_CONFIG = {
  supabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
  googleEnabled:
    Boolean(supabaseUrl && supabaseAnonKey) &&
    import.meta.env.VITE_AUTH_GOOGLE_ENABLED === "true",
  appleEnabled:
    Boolean(supabaseUrl && supabaseAnonKey) &&
    import.meta.env.VITE_AUTH_APPLE_ENABLED === "true",
  guestEnabled: import.meta.env.VITE_AUTH_GUEST_ENABLED !== "false",
  requireVerification: import.meta.env.VITE_AUTH_REQUIRE_VERIFICATION !== "false",
  legalEntityName:
    (import.meta.env.VITE_LEGAL_ENTITY_NAME as string | undefined) ||
    "Priyanshu Solanki (STYLIQ)",
  productionDomain:
    (import.meta.env.VITE_PRODUCTION_DOMAIN as string | undefined) ||
    "https://styliq.example.com",
  supportEmail:
    (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined) || "support@example.com",
  privacyEmail:
    (import.meta.env.VITE_PRIVACY_EMAIL as string | undefined) || "privacy@example.com",
} as const;

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!AUTH_CONFIG.supabaseConfigured) return null;
  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        flowType: "pkce",
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}

export type AuthUserState = {
  user: User;
  session: Session;
  emailVerified: boolean;
} | null;

export async function recordLegalAndConsents(params: {
  userId: string;
  source: "web_register" | "oauth_register" | "settings";
  marketingConsent?: boolean;
  aiFittingConsent?: boolean;
}) {
  const sb = getSupabase();
  if (!sb) return;
  try {
    await sb.from("legal_acceptances").insert([
      {
        user_id: params.userId,
        doc_type: "terms",
        version: "draft-1.0",
        source: params.source,
      },
      {
        user_id: params.userId,
        doc_type: "privacy_policy",
        version: "draft-1.0",
        source: params.source,
      },
    ]);

    const consents = [
      {
        user_id: params.userId,
        consent_type: "adult_18_plus",
        policy_version: "draft-1.0",
        granted: true,
      },
      {
        user_id: params.userId,
        consent_type: "terms_privacy",
        policy_version: "draft-1.0",
        granted: true,
      },
    ];
    if (typeof params.marketingConsent === "boolean") {
      consents.push({
        user_id: params.userId,
        consent_type: "marketing_email",
        policy_version: "draft-1.0",
        granted: params.marketingConsent,
      });
    }
    if (typeof params.aiFittingConsent === "boolean") {
      consents.push({
        user_id: params.userId,
        consent_type: "photo_processing",
        policy_version: "draft-1.0",
        granted: params.aiFittingConsent,
      });
    }
    await sb.from("consent_records").insert(consents);
  } catch {
    // Non-fatal in preview if migrations are pending
  }
}

export async function updateConsentRecord(
  userId: string,
  consentType: "marketing_email" | "photo_processing" | "product_analytics" | "profile_personalization" | "ai_text_processing",
  granted: boolean,
) {
  const sb = getSupabase();
  if (!sb) return { error: null };
  return sb.from("consent_records").insert({
    user_id: userId,
    consent_type: consentType,
    policy_version: "draft-1.0",
    granted,
  });
}

export async function syncStyleProfile(
  userId: string,
  patch: {
    displayName?: string;
    climateZone?: string;
    budgetInr?: number;
    preferredFits?: string[];
    preferredStyles?: string[];
    preferredColors?: string[];
    heightCm?: number | null;
    proportionNote?: string | null;
  },
) {
  const sb = getSupabase();
  if (!sb) return;
  try {
    if (patch.displayName) {
      await sb
        .from("profiles")
        .update({ display_name: patch.displayName.slice(0, 80) })
        .eq("id", userId);
    }
    await sb.from("style_profiles").upsert(
      {
        user_id: userId,
        climate_zone: patch.climateZone || "moderate",
        monthly_budget_minor: Math.max(0, Math.round((patch.budgetInr ?? 2500) * 100)),
        preferred_fits: patch.preferredFits || ["relaxed"],
        style_archetypes: patch.preferredStyles || ["minimalist"],
        preferred_colors: patch.preferredColors || [],
        height_cm: patch.heightCm ?? null,
        proportion_note: patch.proportionNote ?? null,
      },
      { onConflict: "user_id" },
    );
  } catch {
    // Graceful fallback when Supabase tables are not migrated yet
  }
}

export async function trackExportRequest(userId: string) {
  const sb = getSupabase();
  if (!sb) return;
  try {
    await sb.from("data_export_requests").insert({
      user_id: userId,
      status: "ready",
      format: "json",
      completed_at: new Date().toISOString(),
    });
  } catch {
    // ignore if table not migrated yet
  }
}

export async function trackDeletionRequest(userId: string, reason?: string) {
  const sb = getSupabase();
  if (!sb) return;
  try {
    await sb.from("account_deletion_requests").insert({
      user_id: userId,
      status: "requested",
      reason: reason?.slice(0, 240) || null,
    });
  } catch {
    // ignore if table not migrated yet
  }
}
