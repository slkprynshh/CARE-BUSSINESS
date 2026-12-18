import { useState } from "react";
import { PASSWORD_MIN_LENGTH, validateEmail, validatePassword } from "./authCore.mjs";
import {
  AUTH_CONFIG,
  AuthUserState,
  getSupabase,
  trackDeletionRequest,
  trackExportRequest,
  updateConsentRecord,
} from "./supabaseAuth";

export function AccountAndLegalPages({
  page,
  authState,
  guestData,
  consents,
  onToggleConsent,
  onUpdateDisplayName,
  onExportJson,
  onClearLocalData,
  onSignOut,
  go,
  note,
}: {
  page:
    | "Account settings"
    | "Privacy settings"
    | "Security settings"
    | "Export data"
    | "Delete account"
    | "Privacy policy"
    | "Terms"
    | "Cookie policy"
    | "AI policy"
    | "Contact";
  authState: AuthUserState;
  guestData: unknown;
  consents: { analytics: boolean; aiText: boolean; marketing: boolean; photoFitting: boolean };
  onToggleConsent: (key: "analytics" | "aiText" | "marketing" | "photoFitting", next: boolean) => void;
  onUpdateDisplayName: (name: string) => void;
  onExportJson: () => void;
  onClearLocalData: () => void;
  onSignOut: () => void;
  go: (p: string) => void;
  note: (m: string) => void;
}) {
  const [nameInput, setNameInput] = useState(
    authState?.user.user_metadata?.display_name || "",
  );
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [deleteReason, setDeleteReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const supabase = getSupabase();

  async function saveAccountName() {
    setError("");
    const clean = nameInput.trim().slice(0, 80);
    onUpdateDisplayName(clean);
    if (supabase && authState?.user) {
      await supabase.auth.updateUser({ data: { display_name: clean } });
      await supabase.from("profiles").update({ display_name: clean || "STYLIQ Member" }).eq("id", authState.user.id);
    }
    note("Display name updated.");
  }

  async function requestEmailChange() {
    setError("");
    const check = validateEmail(newEmail);
    if (!check.valid) return setError(check.error || "Enter a valid new email.");
    if (!supabase || !authState) return setError("Sign in first to change your email.");
    setBusy(true);
    const { error: e } = await supabase.auth.updateUser({ email: check.normalized });
    setBusy(false);
    if (e) return setError("Unable to start email update right now.");
    setNewEmail("");
    setStatus("Verification sent to your new email address. Change applies after confirmation.");
  }

  async function updateAccountPassword() {
    setError("");
    const check = validatePassword(newPassword, authState?.user.email || "");
    if (!check.valid) return setError(check.error || `Use a ${PASSWORD_MIN_LENGTH}+ character passphrase.`);
    if (!supabase || !authState) return setError("Sign in first to change password.");
    setBusy(true);
    const { error: e } = await supabase.auth.updateUser({ password: newPassword });
    setBusy(false);
    if (e) return setError("Could not update password. Sign in again and retry.");
    setNewPassword("");
    setStatus("Password updated cleanly.");
  }

  async function handlePermanentDelete() {
    setError("");
    if (confirmText.trim() !== "DELETE") {
      return setError('Type "DELETE" exactly to confirm permanent account deletion.');
    }
    setBusy(true);
    if (authState?.user && authState.session) {
      await trackDeletionRequest(authState.user.id, deleteReason);
      try {
        const res = await fetch("/api/auth/account/delete", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authState.session.access_token}`,
          },
          body: JSON.stringify({ confirmText: "DELETE" }),
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          setBusy(false);
          return setError(
            payload.error ||
              "Server-side account deletion requires SUPABASE_SERVICE_ROLE_KEY configuration. Local data was preserved until confirmed.",
          );
        }
      } catch {
        setBusy(false);
        return setError("Network error during account deletion. Retry safely.");
      }
    }
    await onSignOut();
    onClearLocalData();
    setBusy(false);
  }

  return (
    <div className="formStack">
      {error && (
        <p role="alert" className="alertBox">
          {error}
        </p>
      )}
      {status && (
        <p role="status" className="okBox">
          {status}
        </p>
      )}

      {page === "Account settings" && (
        <section>
          <small>Settings · Account</small>
          <h2>{authState ? authState.user.email : "Guest session"}</h2>
          <label>
            Display name
            <input value={nameInput} onChange={(e) => setNameInput(e.target.value)} maxLength={80} />
          </label>
          <button type="button" className="dark full" onClick={saveAccountName}>
            Save display name
          </button>

          {authState && (
            <>
              <label>
                Change email (requires verification)
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="new-email@example.com"
                />
              </label>
              <button type="button" className="full" disabled={busy} onClick={requestEmailChange}>
                Send email change verification
              </button>

              <label>
                Change password ({PASSWORD_MIN_LENGTH}+ char passphrase)
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New passphrase"
                />
              </label>
              <button type="button" className="full" disabled={busy} onClick={updateAccountPassword}>
                Update password
              </button>
              <button type="button" className="full" onClick={onSignOut}>
                Sign out
              </button>
            </>
          )}
          <button type="button" className="full" onClick={() => go("Delete account")}>
            Delete account &amp; data →
          </button>
        </section>
      )}

      {page === "Privacy settings" && (
        <section>
          <small>DPDP &amp; GDPR Controls</small>
          <h2>Consent management</h2>
          <p>Withdraw or grant optional consents anytime without losing core styling.</p>
          {(
            [
              ["analytics", "product_analytics", "Product analytics (zero PII / photos)"],
              ["aiText", "ai_text_processing", "AI text explanations (strict budget rules still run)"],
              ["photoFitting", "photo_processing", "Virtual fitting photo confirmation"],
              ["marketing", "marketing_email", "Email product & drop updates"],
            ] as const
          ).map(([localKey, dbKey, label]) => (
            <label key={localKey} className="checkLine">
              <input
                type="checkbox"
                checked={consents[localKey]}
                onChange={async (e) => {
                  const next = e.target.checked;
                  onToggleConsent(localKey, next);
                  if (authState?.user) await updateConsentRecord(authState.user.id, dbKey, next);
                  note(next ? "Consent recorded." : "Consent withdrawn.");
                }}
              />
              <span>{label}</span>
            </label>
          ))}
        </section>
      )}

      {page === "Security settings" && (
        <section>
          <small>Security &amp; Providers</small>
          <h2>Authentication status</h2>
          <p>
            Status:{" "}
            <strong>
              {authState
                ? authState.emailVerified
                  ? "Verified email session"
                  : "Unverified email (sync restricted)"
                : "Guest local session"}
            </strong>
          </p>
          {authState && (
            <>
              <p>User ID: {authState.user.id}</p>
              <button
                type="button"
                className="full"
                onClick={async () => {
                  if (supabase) await supabase.auth.signOut({ scope: "global" });
                  onSignOut();
                }}
              >
                Sign out from all active sessions
              </button>
            </>
          )}
          <button type="button" className="full" onClick={() => go("Reset password")}>
            Update password
          </button>
        </section>
      )}

      {page === "Export data" && (
        <section>
          <small>Right to Access &amp; Portability</small>
          <h2>Export your personal data</h2>
          <p>
            Includes your profile, wardrobe entries, saved looks and preferences in machine-readable JSON.
          </p>
          <button
            type="button"
            className="dark full"
            onClick={async () => {
              if (authState?.user) await trackExportRequest(authState.user.id);
              onExportJson();
            }}
          >
            Download JSON export (styliq.json)
          </button>
          <details>
            <summary>Preview JSON payload</summary>
            <pre className="jsonPreview">{JSON.stringify(guestData, null, 2)}</pre>
          </details>
        </section>
      )}

      {page === "Delete account" && (
        <section>
          <small>Permanent Account &amp; Data Deletion</small>
          <h2>Delete your STYLIQ account</h2>
          <p>
            This permanently deletes your local wardrobe/photos and initiates server deletion of your authentication account and profile records (not temporary deactivation). Any active external store/app-store subscriptions must be cancelled separately in your billing provider.
          </p>
          <label>
            Optional reason
            <input
              maxLength={240}
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              placeholder="Optional feedback"
            />
          </label>
          <label>
            Type DELETE to confirm
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
            />
          </label>
          <button
            type="button"
            className="dark full"
            disabled={busy}
            onClick={handlePermanentDelete}
          >
            {busy ? "Deleting…" : "Permanently delete account & data"}
          </button>
        </section>
      )}

      {page === "Privacy policy" && (
        <section>
          <small>Draft Policy (Pending Legal Review)</small>
          <h2>Privacy Policy &amp; Data Inventory</h2>
          <p>
            <strong>Data Fiduciary / Operator:</strong> {AUTH_CONFIG.legalEntityName} ·{" "}
            <strong>Grievance Contact:</strong> {AUTH_CONFIG.privacyEmail}
          </p>
          <p>
            Prepared with India DPDP Act 2023 / DPDP Rules 2025, GDPR, CCPA and App Store / Play Store account-deletion practices in mind. Does not constitute formal legal certification until counsel review.
          </p>
          <div className="policyTable">
            <p>
              <strong>Account Data:</strong> Email &amp; auth metadata · Lawful basis: Contract / service delivery · Stored in Supabase Auth ({AUTH_CONFIG.productionDomain}) · Deleted on `/delete-account`.
            </p>
            <p>
              <strong>Style &amp; Wardrobe Data:</strong> Fits, budget, wardrobe items · Lawful basis: Explicit user action / consent · Editable &amp; exportable in JSON.
            </p>
            <p>
              <strong>Virtual Fitting Photos:</strong> Processed in memory / optional local preview; sent to AI image endpoint only on explicit user action &amp; confirmation. Zero sale of personal data.
            </p>
          </div>
        </section>
      )}

      {page === "Terms" && (
        <section>
          <small>Draft Terms of Service (Pending Legal Review)</small>
          <h2>Terms of Service</h2>
          <p>
            <strong>Adults Only (18+):</strong> STYLIQ is strictly for individuals aged 18 and older.
          </p>
          <p>
            <strong>Guidance &amp; Shopping Disclaimer:</strong> Outfit, grooming and estimated price bands are informational only. Final prices, sizes and checkout occur on external retailer sites.
          </p>
          <p>
            <strong>Operator Placeholder:</strong> {AUTH_CONFIG.legalEntityName} · Support: {AUTH_CONFIG.supportEmail}
          </p>
        </section>
      )}

      {page === "Cookie policy" && (
        <section>
          <small>Draft Cookie &amp; Storage Policy</small>
          <h2>Cookies &amp; Local Storage</h2>
          <p>
            STYLIQ uses strictly necessary browser storage and Supabase Auth session storage for authentication state, wardrobe data and consent preferences. No third-party ad-tracking cookies are used.
          </p>
        </section>
      )}

      {page === "AI policy" && (
        <section>
          <small>Draft AI &amp; Ethics Policy</small>
          <h2>AI &amp; Style Intelligence Policy</h2>
          <p>
            Authentication consumes zero LLM tokens. Core outfit matching runs deterministically in code. When optional AI image generation is triggered with explicit confirmation, photos are sent solely for that generation — never for attractiveness scoring, body shaming, skin lightening or sensitive-trait inference.
          </p>
        </section>
      )}

      {page === "Contact" && (
        <section>
          <small>Support &amp; Grievance Contact</small>
          <h2>Contact STYLIQ</h2>
          <p>Customer Support: {AUTH_CONFIG.supportEmail}</p>
          <p>Privacy &amp; Data Grievance: {AUTH_CONFIG.privacyEmail}</p>
          <p>Legal Operator: {AUTH_CONFIG.legalEntityName}</p>
          <button type="button" className="full" onClick={() => go("Delete account")}>
            Account deletion &amp; data requests →
          </button>
        </section>
      )}
    </div>
  );
}
