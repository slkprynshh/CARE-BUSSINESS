import { useEffect, useState } from "react";
import { Eye, EyeOff, Lock, MailCheck, ShieldCheck } from "lucide-react";
import {
  getSafeRedirectPath,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validatePassword,
  validateRegistrationInput,
} from "./authCore.mjs";
import { AUTH_CONFIG, getSupabase, recordLegalAndConsents } from "./supabaseAuth";

interface AuthPagesProps {
  page: "Login" | "Register" | "Verify email" | "Forgot password" | "Reset password" | "Auth callback";
  go: (page: string) => void;
  onSignedIn: (params: { isNewSignup?: boolean; displayName?: string; marketing?: boolean }) => void;
  note: (msg: string) => void;
}

const COOLDOWN_SECONDS = 60;

export function AuthPages({ page, go, onSignedIn, note }: AuthPagesProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [isAdultConfirmed, setIsAdultConfirmed] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [needsOAuthLegalGate, setNeedsOAuthLegalGate] = useState(false);

  const supabase = getSupabase();
  const passEval = validatePassword(password, email);

  useEffect(() => {
    setError("");
    setStatus("");
    setPassword("");
    setConfirmPassword("");
  }, [page]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  // Handle PKCE /auth/callback exchange safely
  useEffect(() => {
    if (page !== "Auth callback") return;
    let cancelled = false;

    async function completeCallback() {
      if (!supabase) {
        if (!cancelled) setError("Authentication provider is not configured in this environment.");
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      const errDesc = params.get("error_description");
      const nextRaw = params.get("next");
      const safeNext = getSafeRedirectPath(nextRaw, "/");

      if (errDesc) {
        if (!cancelled) setError("This verification or sign-in link has expired or is invalid.");
        return;
      }
      if (code) {
        const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
        if (exErr) {
          if (!cancelled) setError("Verification link could not be validated. Please request a fresh one.");
          return;
        }
      }
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      if (!data.session?.user) {
        setError("No active verification session found. Please sign in or request a new link.");
        return;
      }
      const meta = data.session.user.user_metadata || {};
      if (meta.is_adult_confirmed !== true) {
        setNeedsOAuthLegalGate(true);
        return;
      }
      if (safeNext === "/reset-password") {
        go("Reset password");
        return;
      }
      note("Email verified and signed in.");
      onSignedIn({ isNewSignup: false });
    }

    void completeCallback();
    return () => {
      cancelled = true;
    };
  }, [page]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) return setError(emailCheck.error || "Enter a valid email address.");
    if (!password) return setError("Please enter your password.");
    if (!supabase) {
      return setError("Live account sign-in is not configured in env vars yet. Continue as Guest below.");
    }

    setLoading(true);
    const { data, error: signInErr } = await supabase.auth.signInWithPassword({
      email: emailCheck.normalized,
      password,
    });
    setLoading(false);

    if (signInErr || !data.user) {
      // Generic message to prevent account enumeration
      return setError("Invalid email or password. Check your details and try again.");
    }
    if (AUTH_CONFIG.requireVerification && !data.user.email_confirmed_at) {
      setStatus("Please verify your email address before syncing your account.");
      go("Verify email");
      return;
    }
    setPassword("");
    onSignedIn({ isNewSignup: false, displayName: data.user.user_metadata?.display_name });
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const regCheck = validateRegistrationInput({
      email,
      password,
      confirmPassword,
      isAdultConfirmed,
      acceptedTerms,
    });
    if (!regCheck.valid) {
      return setError(regCheck.error || "Please check your registration details.");
    }
    if (!supabase) {
      return setError("Live registration requires Supabase env config. Guest access remains open.");
    }

    setLoading(true);
    const { data, error: signUpErr } = await supabase.auth.signUp({
      email: regCheck.email!,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: {
          display_name: displayName.trim().slice(0, 80) || undefined,
          referral_code: referralCode.trim().slice(0, 32) || undefined,
          is_adult_confirmed: true,
          accepted_terms_version: "draft-1.0",
          marketing_consent: marketingConsent,
        },
      },
    });
    setLoading(false);

    if (signUpErr) {
      // Generic anti-enumeration message
      return setError("Could not complete registration. Check your details or try signing in.");
    }

    setPassword("");
    setConfirmPassword("");

    if (data.user?.id && data.session) {
      await recordLegalAndConsents({
        userId: data.user.id,
        source: "web_register",
        marketingConsent,
      });
      onSignedIn({
        isNewSignup: true,
        displayName: displayName.trim() || undefined,
        marketing: marketingConsent,
      });
      return;
    }

    setCooldown(COOLDOWN_SECONDS);
    setStatus("Check your inbox for a verification link to activate your account.");
    go("Verify email");
  }

  async function handleResend() {
    if (cooldown > 0) return;
    setError("");
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) return setError("Enter your registered email address first.");
    if (!supabase) return setStatus("Email resend requires configured Supabase + SMTP.");
    setLoading(true);
    await supabase.auth.resend({
      type: "signup",
      email: emailCheck.normalized,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setLoading(false);
    setCooldown(COOLDOWN_SECONDS);
    setStatus("If an unverified account matches that email, a fresh link has been sent.");
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) return setError(emailCheck.error || "Enter a valid email address.");
    if (!supabase) {
      return setStatus("If an account matches that email, reset instructions will be sent once SMTP is configured.");
    }
    setLoading(true);
    await supabase.auth.resetPasswordForEmail(emailCheck.normalized, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);
    setStatus("If an account exists for that email address, we have sent a password reset link.");
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!passEval.valid) return setError(passEval.error || `Choose a stronger ${PASSWORD_MIN_LENGTH}+ char passphrase.`);
    if (password !== confirmPassword) return setError("Passwords do not match.");
    if (!supabase) return setError("Reset requires a verified recovery link session.");
    setLoading(true);
    const { error: updErr } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (updErr) return setError("Reset link may have expired. Request a new password reset.");
    setPassword("");
    setConfirmPassword("");
    setStatus("Password updated cleanly. You may now sign in with your new passphrase.");
  }

  async function handleOAuth(provider: "google" | "apple") {
    if (!supabase) return;
    setError("");
    setLoading(true);
    const { error: oaErr } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        scopes: provider === "google" ? "openid email profile" : undefined,
      },
    });
    setLoading(false);
    if (oaErr) setError("Could not start provider sign-in. Please retry.");
  }

  async function completeSocialGate() {
    if (!isAdultConfirmed || !acceptedTerms) {
      return setError("Both 18+ eligibility and Terms of Service acceptance are required.");
    }
    if (!supabase) return;
    setLoading(true);
    const { data } = await supabase.auth.updateUser({
      data: {
        is_adult_confirmed: true,
        accepted_terms_version: "draft-1.0",
        marketing_consent: marketingConsent,
      },
    });
    if (data.user?.id) {
      await recordLegalAndConsents({
        userId: data.user.id,
        source: "oauth_register",
        marketingConsent,
      });
    }
    setLoading(false);
    setNeedsOAuthLegalGate(false);
    onSignedIn({ isNewSignup: true, marketing: marketingConsent });
  }

  return (
    <div className="authStack">
      <section>
        <small>
          <ShieldCheck size={14} /> STYLIQ Account
        </small>
        <h2>
          {page === "Login" && "Welcome back"}
          {page === "Register" && "Create your account"}
          {page === "Verify email" && "Verify your email"}
          {page === "Forgot password" && "Forgot password"}
          {page === "Reset password" && "Set new password"}
          {page === "Auth callback" && (needsOAuthLegalGate ? "Confirm eligibility" : "Signing you in")}
        </h2>
        <p>
          {page === "Login" && "Sign in to sync your wardrobe, looks and preferences across devices."}
          {page === "Register" && "Adults 18+ only. Zero phone numbers, photos or body data required to register."}
          {page === "Verify email" && "Verified email keeps account recovery, export and deletion secure."}
          {page === "Forgot password" && "Request a single-use expiring reset link."}
          {page === "Reset password" && `Choose a memorable ${PASSWORD_MIN_LENGTH}+ character passphrase.`}
          {page === "Auth callback" && "Validating single-use verification token safely."}
        </p>

        {!AUTH_CONFIG.supabaseConfigured && (
          <p className="noticeBox">
            Local config notice: Supabase keys are not set yet. Guest mode remains fully usable.
          </p>
        )}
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

        {page === "Auth callback" && needsOAuthLegalGate && (
          <div className="formStack">
            <label className="checkLine">
              <input
                type="checkbox"
                checked={isAdultConfirmed}
                onChange={(e) => setIsAdultConfirmed(e.target.checked)}
              />
              <span>I confirm that I am 18 years or older *</span>
            </label>
            <label className="checkLine">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
              />
              <span>I accept the Terms of Service &amp; Privacy Notice *</span>
            </label>
            <label className="checkLine">
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) => setMarketingConsent(e.target.checked)}
              />
              <span>Optional: email me style updates (not required)</span>
            </label>
            <button className="dark full" disabled={loading} onClick={completeSocialGate}>
              {loading ? "Saving…" : "Continue to STYLIQ"}
            </button>
          </div>
        )}

        {page === "Login" && (
          <form onSubmit={handleLogin} className="formStack" noValidate>
            <label>
              Email address
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <label>
              Password
              <div className="passWrap">
                <input
                  type={showPass ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={showPass ? "Hide password" : "Show password"}
                  onClick={() => setShowPass((v) => !v)}
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            <button type="submit" className="dark full" disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
            </button>
            <p className="trustLine">
              <Lock size={12} aria-hidden="true" /> Encrypted sign-in · Delete your data anytime
            </p>

            {(AUTH_CONFIG.googleEnabled || AUTH_CONFIG.appleEnabled) && (
              <div className="formStack">
                {AUTH_CONFIG.googleEnabled && (
                  <button
                    type="button"
                    className="full"
                    disabled={loading}
                    onClick={() => handleOAuth("google")}
                  >
                    Continue with Google
                  </button>
                )}
                {AUTH_CONFIG.appleEnabled && (
                  <button
                    type="button"
                    className="dark full"
                    disabled={loading}
                    onClick={() => handleOAuth("apple")}
                  >
                    Continue with Apple
                  </button>
                )}
              </div>
            )}

            <div className="row">
              <button type="button" onClick={() => go("Forgot password")}>
                Forgot password
              </button>
              <button type="button" onClick={() => go("Register")}>
                Create account
              </button>
            </div>
            {AUTH_CONFIG.guestEnabled && (
              <button type="button" className="full" onClick={() => go("Home")}>
                Continue as Guest
              </button>
            )}
          </form>
        )}

        {page === "Register" && (
          <form onSubmit={handleRegister} className="formStack" noValidate>
            <label>
              Email address *
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <label>
              Password ({PASSWORD_MIN_LENGTH}–{PASSWORD_MAX_LENGTH} characters) *
              <div className="passWrap">
                <input
                  type={showPass ? "text" : "password"}
                  autoComplete="new-password"
                  maxLength={PASSWORD_MAX_LENGTH}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={`Passphrase of ${PASSWORD_MIN_LENGTH}+ characters`}
                  required
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={showPass ? "Hide password" : "Show password"}
                  onClick={() => setShowPass((v) => !v)}
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <small className="helperSmall">
                Strength: {password ? passEval.strengthLabel : `Enter ${PASSWORD_MIN_LENGTH}+ chars`} · Paste &amp; password managers supported
              </small>
            </label>
            <label>
              Confirm password *
              <div className="passWrap">
                <input
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  maxLength={PASSWORD_MAX_LENGTH}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={showConfirm ? "Hide confirmation password" : "Show confirmation password"}
                  onClick={() => setShowConfirm((v) => !v)}
                >
                  {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            <label>
              Display name (optional)
              <input
                type="text"
                autoComplete="name"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </label>
            <label>
              Referral code (optional)
              <input
                type="text"
                maxLength={32}
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value)}
              />
            </label>

            <div className="consentGroup">
              <label className="checkLine">
                <input
                  type="checkbox"
                  checked={isAdultConfirmed}
                  onChange={(e) => setIsAdultConfirmed(e.target.checked)}
                />
                <span>
                  I confirm I am 18 years or <span className="noWrapInline">older&nbsp;*</span>
                </span>
              </label>
              <label className="checkLine">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                />
                <span>
                  I accept the{" "}
                  <span className="noWrapInline">
                    <button type="button" className="inlineLink" onClick={() => go("Terms")}>
                      Terms of Service
                    </button>
                    &nbsp;*
                  </span>
                </span>
              </label>
              <label className="checkLine">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                />
                <span>Optional: receive styling tips &amp; release updates by email</span>
              </label>
            </div>

            <p className="privacyMini">
              Privacy Notice: We process your email and password solely to authenticate your account. Operated by {AUTH_CONFIG.legalEntityName}.
            </p>

            <button type="submit" className="dark full" disabled={loading}>
              {loading ? "Creating account…" : "Create account"}
            </button>
            <p className="trustLine">
              <Lock size={12} aria-hidden="true" /> Encrypted sign-in · Delete your data anytime
            </p>
            <button type="button" className="full" onClick={() => go("Login")}>
              Already have an account? Sign in
            </button>
          </form>
        )}

        {page === "Verify email" && (
          <div className="formStack">
            <p className="centerRow">
              <MailCheck size={22} /> Check your inbox and open the verification link.
            </p>
            <label>
              Registered email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>
            <button
              type="button"
              className="dark full"
              disabled={loading || cooldown > 0}
              onClick={handleResend}
            >
              {cooldown > 0 ? `Resend available in ${cooldown}s` : "Resend verification email"}
            </button>
            <button type="button" className="full" onClick={() => go("Login")}>
              Back to Sign in
            </button>
          </div>
        )}

        {page === "Forgot password" && (
          <form onSubmit={handleForgot} className="formStack" noValidate>
            <label>
              Email address
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <button type="submit" className="dark full" disabled={loading}>
              {loading ? "Sending…" : "Send reset link"}
            </button>
            <button type="button" className="full" onClick={() => go("Login")}>
              Back to Sign in
            </button>
          </form>
        )}

        {page === "Reset password" && (
          <form onSubmit={handleReset} className="formStack" noValidate>
            <label>
              New password ({PASSWORD_MIN_LENGTH}–{PASSWORD_MAX_LENGTH} characters)
              <input
                type={showPass ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <label>
              Confirm new password
              <input
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="dark full" disabled={loading}>
              {loading ? "Updating…" : "Update password"}
            </button>
          </form>
        )}
      </section>

      <div className="legalFooterLinks">
        <button type="button" className="inlineLink" onClick={() => go("Privacy policy")}>
          Privacy Policy
        </button>
        <button type="button" className="inlineLink" onClick={() => go("Terms")}>
          Terms
        </button>
        <button type="button" className="inlineLink" onClick={() => go("Contact")}>
          Support
        </button>
      </div>
    </div>
  );
}
